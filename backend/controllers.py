import base64
import json
import hashlib
import datetime
import os
import asyncio
from uuid import uuid4
from typing import Dict, Any
from fastapi import HTTPException
from boto3.dynamodb.conditions import Key
from .repositories import OperacoesRepository
from .models import StatusUpdateModel, OperacaoCreate

def generate_hash(data: str) -> str:
    return hashlib.sha256(data.encode()).hexdigest()

# Inicializa o Fernet usando a chave da variável de ambiente ou gerando uma nova persistente
SECRET_KEY = os.getenv("PAGINATION_SECRET_KEY")
if not SECRET_KEY:
    SECRET_KEY = Fernet.generate_key().decode('utf-8')
    
# Importação tardia do Fernet caso a dependência cryptography seja necessária
from cryptography.fernet import Fernet
fernet = Fernet(SECRET_KEY.encode('utf-8'))

# Helpers de Token para paginação
def encode_token(last_key: dict) -> str:
    if not last_key:
        return ""
    try:
        json_str = json.dumps(last_key)
        encrypted = fernet.encrypt(json_str.encode('utf-8'))
        return encrypted.decode('utf-8')
    except Exception:
        return ""

def decode_token(token: str) -> dict:
    if not token:
        return None
    try:
        decrypted = fernet.decrypt(token.encode('utf-8'))
        return json.loads(decrypted.decode('utf-8'))
    except Exception:
        raise HTTPException(status_code=400, detail="Token de paginação inválido ou expirado")


class OperacoesController:
    def __init__(self, repository: OperacoesRepository):
        self.repository = repository

    async def list_operacoes(self, limit: int, next_token: str = None, usuario: str = None) -> Dict[str, Any]:
        start_key = decode_token(next_token)
        try:
            if not usuario or usuario == "admin":
                items, last_key = await self.repository.scan_items(limit, start_key)
            else:
                items, last_key = await self.repository.query_user_items(usuario, limit, start_key)
                
            return {
                "items": items,
                "next_token": encode_token(last_key) if last_key else None
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Erro ao listar operações: {str(e)}")

    async def search_unificada(self, valor: str, limit: int = 50) -> Dict[str, Any]:
        try:
            # DISPARA AMBAS AS QUERIES EM PARALELO CONCORRENTE COM AIOBOTO3
            items_usuario, items_arquivo = await asyncio.gather(
                self.repository.query_index("gsi_codigo_usuario", Key("codigo_usuario").eq(valor), limit),
                self.repository.query_index("gsi_nome_arquivo", Key("nome_arquivo").eq(valor), limit)
            )
            
            # Unifica os resultados
            unificados = items_usuario + items_arquivo
            
            # Remove possíveis duplicatas baseadas na chave primária composta
            vistos = set()
            items_unicos = []
            for item in unificados:
                chave = (item["identificador_operacao"], item["data_criacao"])
                if chave not in vistos:
                    vistos.add(chave)
                    items_unicos.append(item)
                    
            # Ordena localmente por data de criação decrescente (mais recentes primeiro)
            items_unicos.sort(key=lambda x: x.get("data_criacao", ""), reverse=True)
            
            return {"items": items_unicos[:limit]}
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Erro ao realizar busca concorrente: {str(e)}")

    async def update_status(self, data: StatusUpdateModel) -> Dict[str, Any]:
        try:
            item = await self.repository.get_item(data.identificador_operacao, data.data_criacao)
            if not item:
                raise HTTPException(status_code=404, detail="Operação não encontrada")
                
            await self.repository.update_status(data.identificador_operacao, data.data_criacao, data.codigo_estado)
            return {"status": "success", "message": "Estado da operação atualizado com sucesso"}
        except HTTPException as he:
            raise he
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Erro ao atualizar status: {str(e)}")

    async def create_operacao(self, data: OperacaoCreate) -> Dict[str, Any]:
        identificador = str(uuid4())
        data_criacao = datetime.datetime.now(datetime.timezone.utc).isoformat()
        
        item = {
            "identificador_operacao": identificador,
            "data_criacao": data_criacao,
            "codigo_usuario": data.codigo_usuario,
            "nome_arquivo": data.nome_arquivo,
            "chave_localizacao_arquivo": data.chave_localizacao_arquivo,
            "codigo_estado": data.codigo_estado,
        }
        item["codigo_unicidade_arquivo"] = generate_hash(json.dumps(item))
        
        try:
            await self.repository.create_item(item)
            return item
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Erro ao salvar nova operação: {str(e)}")
