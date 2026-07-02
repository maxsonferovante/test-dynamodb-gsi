import { Box, Flex, HStack, Text, Input, Button, NativeSelect } from "@chakra-ui/react"

interface FilterControlsProps {
  filterValue: string
  setFilterValue: (val: string) => void
  limit: number
  setLimit: (limit: number) => void
}

export default function FilterControls({
  filterValue,
  setFilterValue,
  limit,
  setLimit,
}: FilterControlsProps) {
  return (
    <Box bg="#0a0a0a" p="6" borderRadius="lg" border="1px solid #222">
      <Flex direction={{ base: "column", md: "row" }} gap="4" align="end" justify="space-between">
        {/* Busca / Filtros no Front-end */}
        <Flex direction="column" gap="2" flex="1" width="100%">
          <Text fontSize="xs" fontWeight="bold" color="#888" textTransform="uppercase">
            Filtrar em Memória (Front-end)
          </Text>
          <HStack width="100%" gap="3" direction={{ base: "column", sm: "row" }}>
            <Input
              size="sm"
              placeholder="Filtrar por código do usuário ou nome do arquivo..."
              value={filterValue}
              onChange={(e) => setFilterValue(e.target.value)}
              bg="#000"
              color="#fff"
              borderColor="#333"
              _focus={{ borderColor: "#ffffff", boxShadow: "none" }}
            />

            {filterValue && (
              <Button
                size="sm"
                onClick={() => setFilterValue("")}
                variant="solid"
                bg="#222"
                color="#fff"
                _hover={{ bg: "#333" }}
                px="4"
              >
                Limpar
              </Button>
            )}
          </HStack>
        </Flex>

        {/* Limite de Paginação */}
        <Flex direction="column" gap="2" width={{ base: "100%", md: "auto" }}>
          <Text fontSize="xs" fontWeight="bold" color="#888" textTransform="uppercase">
            Itens por Página
          </Text>
          <NativeSelect.Root size="sm" width="140px" variant="outline" color="#fff" borderColor="#333">
            <NativeSelect.Field
              value={limit}
              onChange={(e) => setLimit(Number(e.currentTarget.value))}
              bg="#000"
            >
              <option value="10" style={{ background: '#000' }}>10 itens</option>
              <option value="100" style={{ background: '#000' }}>100 itens</option>
              <option value="250" style={{ background: '#000' }}>250 itens</option>
              <option value="500" style={{ background: '#000' }}>500 itens</option>
              <option value="750" style={{ background: '#000' }}>750 itens</option>
              <option value="1000" style={{ background: '#000' }}>1000 itens</option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Flex>
      </Flex>
    </Box>
  )
}
