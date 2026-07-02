import aioboto3
import os
from typing import Dict, Any, List, Tuple

class OperacoesRepository:
    def __init__(self):
        self.session = aioboto3.Session()
        self.endpoint_url = os.getenv('DYNAMODB_ENDPOINT', 'http://localhost:4566')
        self.region_name = 'us-east-1'
        self.aws_access_key_id = 'mock_access_key'
        self.aws_secret_access_key = 'mock_secret_key'

    async def get_item(self, identificador_operacao: str, data_criacao: str) -> Dict[str, Any]:
        async with self.session.resource(
            'dynamodb',
            endpoint_url=self.endpoint_url,
            region_name=self.region_name,
            aws_access_key_id=self.aws_access_key_id,
            aws_secret_access_key=self.aws_secret_access_key
        ) as dynamodb:
            table = await dynamodb.Table('operacoes')
            response = await table.get_item(
                Key={
                    "identificador_operacao": identificador_operacao,
                    "data_criacao": data_criacao
                }
            )
            return response.get("Item")

    async def scan_items(self, limit: int, start_key: Dict[str, Any] = None) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        async with self.session.resource(
            'dynamodb',
            endpoint_url=self.endpoint_url,
            region_name=self.region_name,
            aws_access_key_id=self.aws_access_key_id,
            aws_secret_access_key=self.aws_secret_access_key
        ) as dynamodb:
            table = await dynamodb.Table('operacoes')
            scan_kwargs = {"Limit": limit}
            if start_key:
                scan_kwargs["ExclusiveStartKey"] = start_key
            
            response = await table.scan(**scan_kwargs)
            return response.get("Items", []), response.get("LastEvaluatedKey")

    async def query_index(self, index_name: str, key_condition, limit: int) -> List[Dict[str, Any]]:
        async with self.session.resource(
            'dynamodb',
            endpoint_url=self.endpoint_url,
            region_name=self.region_name,
            aws_access_key_id=self.aws_access_key_id,
            aws_secret_access_key=self.aws_secret_access_key
        ) as dynamodb:
            table = await dynamodb.Table('operacoes')
            query_kwargs = {
                "IndexName": index_name,
                "KeyConditionExpression": key_condition,
                "Limit": limit
            }
            response = await table.query(**query_kwargs)
            return response.get("Items", [])

    async def update_status(self, identificador_operacao: str, data_criacao: str, status: str) -> Dict[str, Any]:
        async with self.session.resource(
            'dynamodb',
            endpoint_url=self.endpoint_url,
            region_name=self.region_name,
            aws_access_key_id=self.aws_access_key_id,
            aws_secret_access_key=self.aws_secret_access_key
        ) as dynamodb:
            table = await dynamodb.Table('operacoes')
            return await table.update_item(
                Key={
                    "identificador_operacao": identificador_operacao,
                    "data_criacao": data_criacao
                },
                UpdateExpression="SET codigo_estado = :status",
                ExpressionAttributeValues={
                    ":status": status
                }
            )

    async def create_item(self, item: Dict[str, Any]) -> Dict[str, Any]:
        async with self.session.resource(
            'dynamodb',
            endpoint_url=self.endpoint_url,
            region_name=self.region_name,
            aws_access_key_id=self.aws_access_key_id,
            aws_secret_access_key=self.aws_secret_access_key
        ) as dynamodb:
            table = await dynamodb.Table('operacoes')
            await table.put_item(Item=item)
            return item

    async def query_user_items(self, usuario: str, limit: int, start_key: Dict[str, Any] = None) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        from boto3.dynamodb.conditions import Key
        async with self.session.resource(
            'dynamodb',
            endpoint_url=self.endpoint_url,
            region_name=self.region_name,
            aws_access_key_id=self.aws_access_key_id,
            aws_secret_access_key=self.aws_secret_access_key
        ) as dynamodb:
            table = await dynamodb.Table('operacoes')
            query_kwargs = {
                "IndexName": "gsi_codigo_usuario",
                "KeyConditionExpression": Key("codigo_usuario").eq(usuario),
                "Limit": limit
            }
            if start_key:
                query_kwargs["ExclusiveStartKey"] = start_key
            
            response = await table.query(**query_kwargs)
            return response.get("Items", []), response.get("LastEvaluatedKey")
