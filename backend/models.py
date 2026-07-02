from pydantic import BaseModel

class StatusUpdateModel(BaseModel):
    identificador_operacao: str
    data_criacao: str
    codigo_estado: str  # pendente, processando, concluido, falha

class OperacaoCreate(BaseModel):
    codigo_usuario: str
    nome_arquivo: str
    chave_localizacao_arquivo: str
    codigo_estado: str = "pendente"
