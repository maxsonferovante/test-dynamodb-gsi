terraform {
  required_version = ">= 1.0.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "aws_region" {
  type        = string
  default     = "us-east-1"
  description = "Regiao da AWS"
}

variable "use_localstack" {
  type        = bool
  default     = true
  description = "Se true, configura o provider para apontar para o LocalStack/ministack local"
}

variable "localstack_endpoint" {
  type        = string
  default     = "http://localhost:4566"
  description = "Endpoint do LocalStack/ministack"
}

provider "aws" {
  region = var.aws_region

  # Configuracoes necessarias para apontar para o LocalStack/ministack
  access_key                  = var.use_localstack ? "mock_access_key" : null
  secret_key                  = var.use_localstack ? "mock_secret_key" : null
  skip_credentials_validation = var.use_localstack ? true : false
  skip_metadata_api_check     = var.use_localstack ? true : false
  skip_requesting_account_id  = var.use_localstack ? true : false

  dynamic "endpoints" {
    for_each = var.use_localstack ? [1] : []
    content {
      dynamodb = var.localstack_endpoint
    }
  }
}

resource "aws_dynamodb_table" "operacoes" {
  name         = "operacoes"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "identificador_operacao"
  range_key    = "data_criacao"

  # Nota: Apenas os atributos chave da tabela principal ou dos GSIs
  # precisam ser declarados no bloco 'attribute'.
  # Atributos comuns como 'chave_localizacao_arquivo' e 'codigo_estado'
  # sao dinamicos e serao gravados diretamente pela aplicacao.

  attribute {
    name = "identificador_operacao"
    type = "S"
  }

  attribute {
    name = "data_criacao"
    type = "S"
  }

  attribute {
    name = "codigo_usuario"
    type = "S"
  }

  attribute {
    name = "nome_arquivo"
    type = "S"
  }

  attribute {
    name = "codigo_unicidade_arquivo"
    type = "S"
  }

  # SGI (GSI) 1: codigo do usuario
  global_secondary_index {
    name            = "gsi_codigo_usuario"
    hash_key        = "codigo_usuario"
    range_key       = "data_criacao"
    projection_type = "ALL"
  }

  # SGI (GSI) 2: nome do arquivo da operacao
  global_secondary_index {
    name            = "gsi_nome_arquivo"
    hash_key        = "nome_arquivo"
    range_key       = "data_criacao"
    projection_type = "ALL"
  }

  # SGI (GSI) 3: codigo de unicidade do arquivo
  global_secondary_index {
    name            = "gsi_codigo_unicidade_arquivo"
    hash_key        = "codigo_unicidade_arquivo"
    range_key       = "data_criacao"
    projection_type = "ALL"
  }

  tags = {
    Environment = "Dev"
    Project     = "test-dynamodb-gsi"
  }
}
