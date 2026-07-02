from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
import os
import uvicorn

from .repositories import OperacoesRepository
from .controllers import OperacoesController
from .models import StatusUpdateModel, OperacaoCreate

app = FastAPI(title="DynamoDB MVC Cursor Pagination App")

# Configuração de CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inicialização das Camadas MVC
repository = OperacoesRepository()
controller = OperacoesController(repository)

@app.get("/api/operacoes")
async def get_operacoes(
    limit: int = Query(10, ge=1, le=1000),
    next_token: str = None,
    usuario: str = None
):
    return await controller.list_operacoes(limit, next_token, usuario)

@app.get("/api/operacoes/search")
async def search_operacoes(
    valor: str = Query(...),
    limit: int = Query(50, ge=1, le=1000)
):
    return await controller.search_unificada(valor, limit)

@app.put("/api/operacoes/status")
async def update_status(update_data: StatusUpdateModel):
    return await controller.update_status(update_data)

@app.post("/api/operacoes", status_code=201)
async def create_operacao(create_data: OperacaoCreate):
    return await controller.create_operacao(create_data)

# Resolve caminho da pasta dist (frontend)
current_dir = os.path.dirname(os.path.abspath(__file__))
dist_path = os.path.join(current_dir, "../dist")

# Servindo frontend Next.js estático
app.frontend("/", directory=dist_path, fallback="index.html", check_dir=False)

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
