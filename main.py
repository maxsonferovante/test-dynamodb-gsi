from boto3.dynamodb import conditions
from botocore import config
import boto3
from uuid import uuid4
from boto3.dynamodb.conditions import Key
import datetime
import json
import hashlib
import os
from faker import Faker

fake = Faker('pt_BR')

# Configuração do cliente do DynamoDB apontando para o ministack local (LocalStack)
dynamodb = boto3.resource(
    'dynamodb',
    endpoint_url=os.getenv('DYNAMODB_ENDPOINT', 'http://localhost:4566'),
    region_name='us-east-1',
    aws_access_key_id='mock_access_key',
    aws_secret_access_key='mock_secret_key'
)

table = dynamodb.Table('operacoes')

def get_uuid():
    return str(uuid4())

def generete_hash(data: str):
    return hashlib.sha256(data.encode()).hexdigest()

def print_result(title, items):
    print(f"\n=== {title} ===")
    if not items:
        print("Nenhum registro encontrado.")
        return
    if isinstance(items, list):
        print(f"Total encontrados: {len(items)}")
        for idx, item in enumerate(items, 1):
            print(f"  {idx}. {json.dumps(item, indent=2)}")
    else:
        print(json.dumps(items, indent=2))

def populate_table():
    print("Populando a tabela com dados de teste via BatchWriteItem...")
    
    agora = datetime.datetime.now(datetime.timezone.utc)
    client = dynamodb.meta.client
    
    inserted_items = []
    current_batch = []
    
    for i in range(400):
        current_time = agora + datetime.timedelta(seconds=i)
        
        # Garante dados fixos para os dois primeiros itens para consistência dos testes de main.py
        if i == 0:
            codigo_usuario = "user-abc"
            nome_arquivo = "relatorio_vendas.csv"
            chave_localizacao_arquivo = "s3://bucket-operacoes/relatorio_vendas.csv"
            codigo_estado = "concluido"
            codigo_unicidade_arquivo = "hash-hash-111"
        elif i == 1:
            codigo_usuario = "user-xyz"
            nome_arquivo = "dados_clientes.csv"
            chave_localizacao_arquivo = "s3://bucket-operacoes/dados_clientes.csv"
            codigo_estado = "pendente"
            codigo_unicidade_arquivo = "hash-hash-222"
        else:
            # 398 itens 100% Faker para alta variabilidade
            nome_arquivo = fake.file_name(category='office', extension='csv')
            
            # Usuários específicos do menu de simulação de login
            test_users = ["user-100", "user-200", "user-300", "user-400", "user-500", "user-600", "user-700", "user-800", "user-900"]
            if fake.boolean(chance_of_getting_true=75):
                codigo_usuario = fake.random_element(elements=test_users)
            else:
                codigo_usuario = f"user-{fake.random_int(min=101, max=999)}"
                
            chave_localizacao_arquivo = f"s3://bucket-operacoes/{nome_arquivo}"
            codigo_estado = fake.random_element(elements=('pendente', 'processando', 'concluido', 'falha'))
            codigo_unicidade_arquivo = None

        item = {
            "identificador_operacao": get_uuid() if i >= 2 else f"op-00{i+1}",
            "data_criacao": current_time.isoformat(),
            "codigo_usuario": codigo_usuario,
            "nome_arquivo": nome_arquivo,
            "chave_localizacao_arquivo": chave_localizacao_arquivo,
            "codigo_estado": codigo_estado
        }
        
        if codigo_unicidade_arquivo:
            item["codigo_unicidade_arquivo"] = codigo_unicidade_arquivo
        else:
            item["codigo_unicidade_arquivo"] = generete_hash(json.dumps(item))
            
        # Guarda no array retornado para testar queries e updates
        if i < 10:
            inserted_items.append(item)
            
        current_batch.append({
            'PutRequest': {
                'Item': item
            }
        })
        
        # Envia quando atinge o limite de 25 itens da API BatchWriteItem
        if len(current_batch) == 25:
            request_items = {'operacoes': current_batch}
            while request_items and request_items.get('operacoes'):
                response = client.batch_write_item(RequestItems=request_items)
                unprocessed = response.get('UnprocessedItems', {})
                request_items = unprocessed
            current_batch = []
            
    # Envia qualquer item restante no lote final
    if current_batch:
        request_items = {'operacoes': current_batch}
        while request_items and request_items.get('operacoes'):
            response = client.batch_write_item(RequestItems=request_items)
            unprocessed = response.get('UnprocessedItems', {})
            request_items = unprocessed
            
    print("Tabela populada com sucesso!")
    return inserted_items

def scan_all_items_paginated(limit=100):
    # Recupera todos os itens da tabela usando Scan paginado, sem saber as chaves de antemão
    print(f"\n--- Padrão de Acesso: Scan Paginado (Limit={limit}) ---")
    all_items = []
    scan_kwargs = {'Limit': limit}
    
    page_num = 1
    while True:
        print(f"Buscando página {page_num}...")
        response = table.scan(**scan_kwargs)
        items = response.get('Items', [])
        all_items.extend(items)
        print(f"Página {page_num}: Recuperados {len(items)} itens.")
        
        # Verifica se existe LastEvaluatedKey para decidir se busca os demais itens
        last_evaluated_key = response.get('LastEvaluatedKey')
        if not last_evaluated_key:
            print("Não há mais páginas (LastEvaluatedKey está ausente).")
            break
            
        print(f"LastEvaluatedKey encontrada: {last_evaluated_key}. Buscando próxima página...")
        scan_kwargs['ExclusiveStartKey'] = last_evaluated_key
        page_num += 1
        
    print_result(f"Todos os itens recuperados via Scan Paginado (Total: {len(all_items)})", all_items)
    return all_items

def test_access_patterns(items):
    # Pega referências dos itens criados para as consultas e updates
    op_id = items[0]['identificador_operacao']
    dt_criacao = items[0]['data_criacao']
    
    # 1. Obter uma operação específica pelo Identificador de Operação e Data de Criação (GetItem)
    print(f"\n--- Padrão de Acesso 1: Buscar Operação por ID e Data (GetItem) ---")
    res = table.get_item(
        Key={
            'identificador_operacao': op_id,
            'data_criacao': dt_criacao
        }
    )
    print_result(f"GetItem para ID '{op_id}' e Data '{dt_criacao}'", res.get('Item'))

    # 1b. Buscar operação usando Query (apenas pelo Hash Key da tabela principal)
    print(f"\n--- Padrão de Acesso 1b: Buscar Operação por ID usando Query (apenas Hash Key) ---")
    res_query = table.query(
        KeyConditionExpression=Key('identificador_operacao').eq(op_id)
    )
    print_result(f"Query para ID '{op_id}'", res_query.get('Items'))

    # 2. Consultar todas as operações de um usuário específico ordenadas por data (GSI: gsi_codigo_usuario)
    print(f"\n--- Padrão de Acesso 2: Buscar por Código de Usuário (GSI: gsi_codigo_usuario) ---")
    user_id = "user-abc"
    res = table.query(
        IndexName='gsi_codigo_usuario',
        KeyConditionExpression=Key('codigo_usuario').eq(user_id)
    )
    print_result(f"Operações do usuário '{user_id}' (GSI)", res.get('Items'))

    # 2b. Buscar operações de um usuário criadas a partir de um determinado momento (Range Key do GSI)
    data_limite = dt_criacao
    print(f"\n--- Padrão de Acesso 2b: Buscar por Código de Usuário após uma Data (GSI + Range Key) ---")
    res = table.query(
        IndexName='gsi_codigo_usuario',
        KeyConditionExpression=Key('codigo_usuario').eq(user_id) & Key('data_criacao').gte(data_limite)
    )
    print_result(f"Operações do usuário '{user_id}' a partir de {data_limite} (GSI)", res.get('Items'))

    # 3. Consultar operações por Nome do Arquivo ordenadas por data (GSI: gsi_nome_arquivo)
    print(f"\n--- Padrão de Acesso 3: Buscar por Nome do Arquivo (GSI: gsi_nome_arquivo) ---")
    file_name = "relatorio_vendas.csv"
    res = table.query(
        IndexName='gsi_nome_arquivo',
        KeyConditionExpression=Key('nome_arquivo').eq(file_name)
    )
    print_result(f"Operações com o arquivo '{file_name}' (GSI)", res.get('Items'))

    # 4. Consultar operação por Código de Unicidade do Arquivo (GSI: gsi_codigo_unicidade_arquivo)
    print(f"\n--- Padrão de Acesso 4: Buscar por Código de Unicidade do Arquivo (GSI: gsi_codigo_unicidade_arquivo) ---")
    unique_code = "hash-hash-222"
    res = table.query(
        IndexName='gsi_codigo_unicidade_arquivo',
        KeyConditionExpression=Key('codigo_unicidade_arquivo').eq(unique_code)
    )
    print_result(f"Operação com código de unicidade '{unique_code}' (GSI)", res.get('Items'))

def update_operation_status(items):
    # 5. Atualizar o estado de uma operação
    print(f"\n--- Padrão de Acesso 5: Atualizar Estado da Operação (UpdateItem) ---")
    
    op2 = next(item for item in items if item['identificador_operacao'] == 'op-002')
    op_id = op2['identificador_operacao']
    dt_criacao = op2['data_criacao']
    
    # Buscando estado antes de atualizar para exibição
    res_before = table.get_item(
        Key={
            'identificador_operacao': op_id,
            'data_criacao': dt_criacao
        }
    )
    estado_atual = res_before.get('Item', {}).get('codigo_estado')
    print(f"Estado atual da operação '{op_id}': {estado_atual}")
    
    # Atualizando o estado para 'processando'
    table.update_item(
        Key={
            'identificador_operacao': op_id,
            'data_criacao': dt_criacao
        },
        UpdateExpression="SET codigo_estado = :novo_estado",
        ExpressionAttributeValues={
            ':novo_estado': 'processando'
        }
    )
    
    # Buscando novamente para validar
    res_updated = table.get_item(
        Key={
            'identificador_operacao': op_id,
            'data_criacao': dt_criacao
        }
    )
    print_result(f"Operação '{op_id}' após atualização", res_updated.get('Item'))

if __name__ == "__main__":
    created_items = populate_table()
    # Demonstração do scan paginado com limite de 2 para forçar paginação com nossos 4 registros de teste
    # scan_all_items_paginated(limit=2)
    # Para rodar com limite de 100 conforme solicitado:
    # scan_all_items_paginated(limit=100)
    # test_access_patterns(created_items)
    # update_operation_status(created_items)
