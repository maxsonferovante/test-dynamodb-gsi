# Arquitetura de Paginação por Cursor e Busca Concorrente no DynamoDB

Este documento descreve detalhadamente o funcionamento técnico e funcional do mecanismo de paginação por cursor (Próximo/Anterior), criptografia simétrica de tokens de paginação, consumo no frontend Next.js e a lógica híbrida de busca/filtro utilizando índices secundários globais (GSIs) de forma assíncrona.

---

## 1. Requisitos Funcionais

A aplicação foi projetada para expor um painel de controle operacional de arquivos processados, contendo:
* **Listagem Geral**: Carregamento padrão paginado de todos os itens persistidos.
* **Navegação com Cursors**: Botões "Próxima Página" e "Página Anterior" para navegação fluida de grandes volumes de dados.
* **Tamanhos de Página Dinâmicos**: O usuário pode alterar o limite de registros exibidos por página (10, 100, 250, 500, 750, 1000 itens).
* **Busca Híbrida Inteligente**: Uma caixa de busca rápida que filtra localmente em tempo real os itens carregados. Caso não haja correspondência local, o frontend dispara uma busca automática no backend pesquisando simultaneamente por **Código do Usuário** ou **Nome do Arquivo**.
* **Cadastro de Nova Operação**: Modal com formulário e botão de "Gerar Dados" fictícios para facilitar homologações rápidas.

---

## 2. Requisitos Técnicos

A stack técnica é composta por:
* **Banco de Dados**: DynamoDB rodando no LocalStack/Ministack.
* **Backend**: FastAPI (Python 3.14) estruturado no padrão MVC, assíncrono nativo utilizando **`aioboto3`** para comunicação concorrente com o DynamoDB.
* **Frontend**: Next.js (Node.js v24.15.0) com **Chakra UI v3**, dividido em componentes modulares.
* **Infraestrutura**: Terraform automatizado no startup do container.
* **Segurança**: Criptografia de cursor com **`cryptography.fernet.Fernet`** alimentado por chave secreta via variável de ambiente.

---

## 3. A Técnica de Paginação por Cursor no DynamoDB

Ao contrário de bancos SQL tradicionais (onde usamos `LIMIT` e `OFFSET`), o DynamoDB não suporta offsets eficientes por razões de escalabilidade. A paginação é baseada em cursores físicos usando dois parâmetros de API do DynamoDB:
1. **`ExclusiveStartKey` (Parâmetro de Entrada)**: O ponto de partida físico onde a consulta deve começar a ler os dados.
2. **`LastEvaluatedKey` (Retorno)**: Chave do último item lido no lote atual. Se este parâmetro estiver presente na resposta, significa que existem mais páginas de resultados disponíveis.

### Fluxo de Comunicação
```mermaid
sequenceDiagram
    participant Cliente as Frontend Next.js
    participant API as Backend FastAPI
    participant DB as DynamoDB
    
    Note over Cliente: Página 1
    Cliente->>API: GET /api/operacoes?limit=10
    API->>DB: Scan (Limit=10)
    DB-->>API: Retorna 10 itens e LastEvaluatedKey
    Note over API: Criptografa LastEvaluatedKey para next_token
    API-->>Cliente: Retorna 10 itens e next_token
    
    Note over Cliente: Clique em "Próximo"
    Cliente->>API: GET /api/operacoes?limit=10 e next_token
    Note over API: Decripta next_token para ExclusiveStartKey
    API->>DB: Scan (Limit=10, ExclusiveStartKey)
    DB-->>API: Retorna próximos 10 itens e novo LastEvaluatedKey
    API-->>Cliente: Retorna itens e novo next_token
```

---

## 4. Criptografia Segura dos Tokens de Paginação (Fernet)

### Por que não usar Base64?
O `LastEvaluatedKey` do DynamoDB expõe as chaves primárias físicas do seu banco de dados (ex: `{"identificador_operacao": "UUID", "data_criacao": "Timestamp"}`). 
Se codificarmos apenas em Base64, o cliente poderá ler os nomes das suas colunas e até forjar tokens alterando datas e identificadores manualmente para varrer a base de dados de forma não autorizada (Data Harvesting).

### A Solução com Fernet
Utilizamos criptografia simétrica autenticada baseada em **Fernet** (`AES-128` no modo `CBC` com assinatura `HMAC-SHA256`). O token gerado é impossível de ler ou manipular sem a chave secreta guardada no servidor.

#### Implementação no Backend (`backend/controllers.py`):
```python
import os
import json
from fastapi import HTTPException
from cryptography.fernet import Fernet

# Obtém a chave secreta ou gera uma randômica persistente na sessão do servidor
SECRET_KEY = os.getenv("PAGINATION_SECRET_KEY")
if not SECRET_KEY:
    SECRET_KEY = Fernet.generate_key().decode('utf-8')
    
fernet = Fernet(SECRET_KEY.encode('utf-8'))

def encode_token(last_key: dict) -> str:
    if not last_key:
        return ""
    try:
        json_str = json.dumps(last_key)
        # Encripta o dicionário da chave primária física
        encrypted = fernet.encrypt(json_str.encode('utf-8'))
        return encrypted.decode('utf-8')
    except Exception:
        return ""

def decode_token(token: str) -> dict:
    if not token:
        return None
    try:
        # Decripta e valida a assinatura de integridade
        decrypted = fernet.decrypt(token.encode('utf-8'))
        return json.loads(decrypted.decode('utf-8'))
    except Exception:
        raise HTTPException(status_code=400, detail="Token de paginação inválido ou expirado")
```

---

## 5. Como o Frontend Consome a Paginação (Próximo e Anterior)

O DynamoDB fornece apenas cursor para ir "para a frente" (`next_token`). Para permitir que o usuário volte de página ("Página Anterior"), o frontend armazena um **Histórico de Cursors** na memória do estado do React.

### Estrutura do Histórico no Frontend (`app/page.tsx`):
```typescript
// O histórico guarda os tokens conhecidos. A página 1 sempre começa com null.
const [history, setHistory] = useState<(string | null)[]>([null])
const [currentPageIndex, setCurrentPageIndex] = useState(0)
const [nextToken, setNextToken] = useState<string | null>(null)

// Quando carregamos uma página com sucesso:
const fetchData = async (token: string | null) => {
  setLoading(true)
  try {
    const res = await fetch(`/api/operacoes?limit=${limit}${token ? `&next_token=${token}` : ""}`)
    const data = await res.json()
    
    setItems(data.items || [])
    setNextToken(data.next_token || null)
    
    // Se há um próximo token e estamos na última página já visitada, adicionamos ao histórico
    if (data.next_token && currentPageIndex === history.length - 1) {
      setHistory(prev => [...prev, data.next_token])
    }
  } finally {
    setLoading(false)
  }
}

// Ir para a Próxima Página:
const handleNextPage = () => {
  const nextPageIndex = currentPageIndex + 1
  setCurrentPageIndex(nextPageIndex)
  fetchData(history[nextPageIndex])
}

// Voltar para a Página Anterior:
const handlePrevPage = () => {
  const prevPageIndex = currentPageIndex - 1
  setCurrentPageIndex(prevPageIndex)
  fetchData(history[prevPageIndex]) // Puxa o cursor correto do histórico
}
```

---

## 6. O Processo de Filtro Híbrido (Local + GSI Concorrente)

Como realizamos paginação no banco por Scan físico, ao pesquisar um registro digitado, o termo pode não estar carregado nos 10 registros da página 1. Desenhamos um filtro híbrido:

### Fluxo da Lógica de Filtro
1. **Filtro Local (Rápido)**: O frontend executa um filtro em memória instantâneo na lista carregada:
   ```typescript
   const filteredItems = items.filter(item => 
     item.codigo_usuario.toLowerCase().includes(term) ||
     item.nome_arquivo.toLowerCase().includes(term)
   )
   ```
2. **Fallback Automático (GSI Backend)**: Se `filteredItems.length === 0` e o usuário digitou um termo de busca, um efeito de *debounce* de 400ms aciona a rota do backend: `/api/operacoes/search?valor=<termo>`.

### Concorrência Assíncrona no Backend com `aioboto3`
No backend, o termo de pesquisa pode ser tanto um Código de Usuário quanto um Nome de Arquivo. Em vez de forçar o usuário a selecionar o tipo de filtro, o FastAPI faz duas consultas paralelas aos índices secundários globais (GSIs) do DynamoDB de forma assíncrona:

```python
import asyncio
from boto3.dynamodb.conditions import Key

async def search_unificada(self, valor: str, limit: int = 50) -> Dict[str, Any]:
    # Dispara a busca em ambos os GSIs concorrentemente
    items_usuario, items_arquivo = await asyncio.gather(
        self.repository.query_index("gsi_codigo_usuario", Key("codigo_usuario").eq(valor), limit),
        self.repository.query_index("gsi_nome_arquivo", Key("nome_arquivo").eq(valor), limit)
    )
    
    # Junta as listas e remove registros duplicados
    unificados = items_usuario + items_arquivo
    vistos = set()
    items_unicos = []
    for item in unificados:
        chave = (item["identificador_operacao"], item["data_criacao"])
        if chave not in vistos:
            vistos.add(chave)
            items_unicos.append(item)
            
    # Ordena cronologicamente decrescente
    items_unicos.sort(key=lambda x: x.get("data_criacao", ""), reverse=True)
    return {"items": items_unicos[:limit]}
```

---

## 7. Como Reproduzir este Trabalho Localmente

Para testar o ecossistema completo integrado (DynamoDB Local + Terraform Aplicado no startup + Carga de Dados Fake + API FastAPI + Frontend Compilado), siga as instruções:

### Pré-requisitos
* Ter o **Docker** e **Docker Compose** instalados na sua máquina.

### Execução
Na pasta raiz do projeto, execute o seguinte comando:
```bash
docker compose up --build
```

### Resultados Esperados
1. O container `ministack` inicializará o emulador do DynamoDB na porta `4566`.
2. O container `backend` aguardará o banco subir, executará `terraform init` e `terraform apply` na pasta `infra/` para criar a tabela `operacoes` com seus 3 GSIs.
3. O script `main.py` será executado para criar 400 registros mockados aleatórios com dados gerados via `Faker`.
4. A API FastAPI inicializará servindo o painel Next.js compilado.
5. Acesse no navegador: **[http://localhost:8000](http://localhost:8000)**.
