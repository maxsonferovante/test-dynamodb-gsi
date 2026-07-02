import { Box, Flex, Heading, Text, NativeSelect } from "@chakra-ui/react"
import NovaOperacaoModal from "./NovaOperacaoModal"

interface HeaderProps {
  onSaveSuccess: () => void
  getApiUrl: () => string
  currentUser: string
  setCurrentUser: (user: string) => void
}

export default function Header({ onSaveSuccess, getApiUrl, currentUser, setCurrentUser }: HeaderProps) {
  const usersList = [
    { value: "admin", label: "Administrador (Scan)" },
    { value: "user-100", label: "Usuário 100 (GSI Query)" },
    { value: "user-200", label: "Usuário 200 (GSI Query)" },
    { value: "user-300", label: "Usuário 300 (GSI Query)" },
    { value: "user-400", label: "Usuário 400 (GSI Query)" },
    { value: "user-500", label: "Usuário 500 (GSI Query)" },
    { value: "user-600", label: "Usuário 600 (GSI Query)" },
    { value: "user-700", label: "Usuário 700 (GSI Query)" },
    { value: "user-800", label: "Usuário 800 (GSI Query)" },
    { value: "user-900", label: "Usuário 900 (GSI Query)" },
  ]

  return (
    <Flex align="center" justify="space-between" wrap="wrap" gap="4">
      <Box>
        <Heading size="xl" fontWeight="extrabold" letterSpacing="-0.04em" mb="2">
          Controle de Operações
        </Heading>
        <Text color="#888" fontSize="sm">
          Gerencie e filtre operações utilizando ordenação local e paginação por cursor.
        </Text>
      </Box>

      <Flex align="center" gap="4" wrap="wrap">
        {/* Seletor de Simulação de Login */}
        <Box>
          <Text fontSize="10px" fontWeight="bold" color="#888" mb="1" textTransform="uppercase">
            Simular Login
          </Text>
          <NativeSelect.Root size="sm" width="200px" variant="outline" color="#fff" borderColor="#333">
            <NativeSelect.Field
              value={currentUser}
              onChange={(e) => setCurrentUser(e.currentTarget.value)}
              bg="#000"
            >
              {usersList.map((u) => (
                <option key={u.value} value={u.value} style={{ background: '#000' }}>
                  {u.label}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Box>
        
        <Box pt="4">
          <NovaOperacaoModal onSaveSuccess={onSaveSuccess} getApiUrl={getApiUrl} />
        </Box>
      </Flex>
    </Flex>
  )
}
