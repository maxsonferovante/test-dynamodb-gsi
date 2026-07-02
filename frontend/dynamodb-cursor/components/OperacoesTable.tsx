import {
  Box,
  Flex,
  Spinner,
  Text,
  Badge,
  HStack,
  Button,
  Table,
  NativeSelect
} from "@chakra-ui/react"
import { Operacao } from "../types"

interface OperacoesTableProps {
  sortedItems: Operacao[]
  loading: boolean
  searchingBackend: boolean
  currentPageIndex: number
  nextToken: string | null
  itemsLength: number
  handleStatusChange: (item: Operacao, status: string) => void
  handlePrevPage: () => void
  handleNextPage: () => void
}

export default function OperacoesTable({
  sortedItems,
  loading,
  searchingBackend,
  currentPageIndex,
  nextToken,
  itemsLength,
  handleStatusChange,
  handlePrevPage,
  handleNextPage,
}: OperacoesTableProps) {
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "concluido":
        return "green"
      case "processando":
        return "blue"
      case "pendente":
        return "orange"
      case "falha":
        return "red"
      default:
        return "gray"
    }
  }

  return (
    <Box border="1px solid #222" borderRadius="lg" bg="#0a0a0a" overflow="hidden">
      {loading || searchingBackend ? (
        <Flex justify="center" align="center" py="20" direction="column" gap="4">
          <Spinner size="lg" color="#ffffff" />
          <Text color="#888" fontSize="sm">
            {searchingBackend ? "Buscando no banco via GSI..." : "Consultando registros..."}
          </Text>
        </Flex>
      ) : sortedItems.length === 0 ? (
        <Flex justify="center" align="center" py="20" direction="column">
          <Text color="#888" fontSize="lg" fontWeight="semibold">Nenhum registro correspondente ao filtro</Text>
          <Text color="#555" fontSize="xs" mt="1">Tente mudar o termo de busca ou limpar o filtro.</Text>
        </Flex>
      ) : (
        <Box overflowX="auto" overflowY="auto" maxH="550px">
          <Table.Root size="md" variant="line" color="#fff">
            <Table.Header bg="#111" borderColor="#222" position="sticky" top="0" zIndex="10" boxShadow="0 1px 0 #222">
              <Table.Row borderColor="#222" bg="#111">
                <Table.ColumnHeader color="#888" fontWeight="bold">Operação / UUID</Table.ColumnHeader>
                <Table.ColumnHeader color="#888" fontWeight="bold">Data Criação</Table.ColumnHeader>
                <Table.ColumnHeader color="#888" fontWeight="bold">Usuário</Table.ColumnHeader>
                <Table.ColumnHeader color="#888" fontWeight="bold">Arquivo</Table.ColumnHeader>
                <Table.ColumnHeader color="#888" fontWeight="bold">Estado</Table.ColumnHeader>
                <Table.ColumnHeader color="#888" fontWeight="bold" textAlign="right">Ações</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {sortedItems.map((item) => (
                <Table.Row key={`${item.identificador_operacao}-${item.data_criacao}`} borderColor="#222" _hover={{ bg: "#161616" }}>
                  <Table.Cell>
                    <Text fontWeight="mono" fontSize="xs" color="#ffffff">{item.identificador_operacao}</Text>
                    {item.codigo_unicidade_arquivo && (
                      <Text fontWeight="mono" fontSize="10px" color="#555" mt="0.5">
                        Hash: {item.codigo_unicidade_arquivo.slice(0, 16)}...
                      </Text>
                    )}
                  </Table.Cell>
                  <Table.Cell fontSize="xs" color="#bbb">
                    {new Date(item.data_criacao).toLocaleString("pt-BR")}
                  </Table.Cell>
                  <Table.Cell fontSize="sm">{item.codigo_usuario}</Table.Cell>
                  <Table.Cell>
                    <Text fontSize="sm" fontWeight="medium">{item.nome_arquivo}</Text>
                    <Text fontSize="10px" color="#888" title={item.chave_localizacao_arquivo}>
                      {item.chave_localizacao_arquivo ? item.chave_localizacao_arquivo.slice(0, 30) + '...' : ''}
                    </Text>
                  </Table.Cell>
                  <Table.Cell>
                    <Badge colorPalette={getStatusBadgeColor(item.codigo_estado)} variant="solid" size="sm">
                      {item.codigo_estado}
                    </Badge>
                  </Table.Cell>
                  <Table.Cell textAlign="right">
                    <HStack gap="1" justify="end">
                      <NativeSelect.Root size="xs" width="110px" variant="outline" color="#fff" borderColor="#333">
                        <NativeSelect.Field
                          value={item.codigo_estado}
                          onChange={(e) => handleStatusChange(item, e.currentTarget.value)}
                          bg="#000"
                        >
                          <option value="pendente" style={{ background: '#000' }}>Pendente</option>
                          <option value="processando" style={{ background: '#000' }}>Processando</option>
                          <option value="concluido" style={{ background: '#000' }}>Concluído</option>
                          <option value="falha" style={{ background: '#000' }}>Falha</option>
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                    </HStack>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Box>
      )}

      {/* Rodapé de Paginação */}
      <Flex py="4" px="6" bg="#111" borderTop="1px solid #222" align="center" justify="between" direction={{ base: "column", sm: "row" }} gap="4">
        <Text fontSize="xs" color="#888">
          Página <span style={{ color: '#fff', fontWeight: 'bold' }}>{currentPageIndex + 1}</span> 
          {itemsLength > 0 && ` (mostrando ${sortedItems.length} de ${itemsLength} itens)`}
        </Text>
        <HStack gap="4">
          <Button
            size="sm"
            variant="outline"
            borderColor="#333"
            color="#fff"
            _hover={{ bg: "#222" }}
            disabled={currentPageIndex === 0 || loading}
            onClick={handlePrevPage}
          >
            Anterior
          </Button>
          <Button
            size="sm"
            variant="outline"
            borderColor="#333"
            color="#fff"
            _hover={{ bg: "#222" }}
            disabled={!nextToken || loading}
            onClick={handleNextPage}
          >
            Próximo
          </Button>
        </HStack>
      </Flex>
    </Box>
  )
}
