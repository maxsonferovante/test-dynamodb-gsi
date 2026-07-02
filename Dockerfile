# Stage 1: Build the Next.js frontend
FROM node:24.15.0-alpine AS frontend-builder
WORKDIR /app
COPY frontend/dynamodb-cursor/package*.json ./
RUN npm ci
COPY frontend/dynamodb-cursor/ ./
# Executa o build para exportação estática direto na pasta 'out'
RUN npx next build

# Stage 2: Run the Python backend
FROM ghcr.io/astral-sh/uv:latest AS uv-base
FROM python:3.14-slim

# Copia utilitários do uv
COPY --from=uv-base /uv /uvx /bin/

# Instala curl, unzip e dependências do sistema
RUN apt-get update && apt-get install -y curl unzip && rm -rf /var/lib/apt/lists/*

# Instala Terraform com detecção automática de arquitetura (amd64 ou arm64) para Mac Apple Silicon ou Intel
RUN ARCH=$(dpkg --print-architecture) && \
    curl -fsSL "https://releases.hashicorp.com/terraform/1.9.8/terraform_1.9.8_linux_${ARCH}.zip" -o terraform.zip && \
    unzip terraform.zip -d /usr/local/bin/ && \
    rm terraform.zip

# Diretório de trabalho
WORKDIR /app

# Copia arquivos de dependência do Python
COPY pyproject.toml uv.lock ./

# Instala dependências do python no ambiente global do container
RUN uv pip install --system -r pyproject.toml

# Copia o build estático do frontend Stage 1 para a pasta dist
COPY --from=frontend-builder /app/out ./dist

# Copia pastas do backend, terraform infra e script de população
COPY backend/ ./backend
COPY infra/ ./infra
COPY main.py ./

# Cria o script de inicialização para aguardar o DynamoDB, aplicar o Terraform, popular a base e subir o app
RUN echo '#!/bin/sh\n\
echo "Aguardando inicialização do DynamoDB..."\n\
sleep 5\n\
echo "Inicializando e aplicando Terraform (infraestrutura)..."\n\
cd /app/infra\n\
terraform init\n\
terraform apply -auto-approve || echo "Aviso: Falha ao aplicar Terraform."\n\
cd /app\n\
echo "Executando script de população de dados (main.py)..."\n\
python main.py || echo "Aviso: Falha ao popular a tabela."\n\
echo "Iniciando o servidor FastAPI..."\n\
python -m backend.main' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

# Porta exposta pelo FastAPI
EXPOSE 8000

# Entrypoint script
ENTRYPOINT ["/app/entrypoint.sh"]
