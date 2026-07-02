import { useState } from "react"
import {
  Button,
  Input,
  VStack,
  Flex,
  NativeSelect
} from "@chakra-ui/react"
import {
  DialogActionTrigger,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"

interface NovaOperacaoModalProps {
  onSaveSuccess: () => void
  getApiUrl: () => string
}

export default function NovaOperacaoModal({ onSaveSuccess, getApiUrl }: NovaOperacaoModalProps) {
  const [open, setOpen] = useState(false)
  const [newCodigoUsuario, setNewCodigoUsuario] = useState("")
  const [newNomeArquivo, setNewNomeArquivo] = useState("")
  const [newChaveLocalizacao, setNewChaveLocalizacao] = useState("")
  const [newCodigoEstado, setNewCodigoEstado] = useState("pendente")
  const [isSaving, setIsSaving] = useState(false)

  const handleAutoFill = () => {
    const randomUser = `user-${Math.floor(100 + Math.random() * 900)}`
    const fileTemplates = [
      "relatorio_financeiro.csv",
      "vendas_2026_q2.csv",
      "importacao_usuarios.csv",
      "logs_auditoria.csv",
      "extrato_bancario.csv",
      "dados_faturamento.csv",
      "metricas_performance.csv"
    ]
    const randomFile = fileTemplates[Math.floor(Math.random() * fileTemplates.length)]
    const randomS3 = `s3://bucket-operacoes/${randomFile}`
    const states = ["pendente", "processando", "concluido", "falha"]
    const randomState = states[Math.floor(Math.random() * states.length)]

    setNewCodigoUsuario(randomUser)
    setNewNomeArquivo(randomFile)
    setNewChaveLocalizacao(randomS3)
    setNewCodigoEstado(randomState)
  }

  const handleSubmitNewRecord = async () => {
    if (!newCodigoUsuario || !newNomeArquivo || !newChaveLocalizacao) {
      alert("Por favor, preencha todos os campos obrigatórios.")
      return
    }

    setIsSaving(true)
    const baseUrl = getApiUrl()

    try {
      const response = await fetch(`${baseUrl}/api/operacoes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          codigo_usuario: newCodigoUsuario,
          nome_arquivo: newNomeArquivo,
          chave_localizacao_arquivo: newChaveLocalizacao,
          codigo_estado: newCodigoEstado
        })
      })

      if (response.ok) {
        setNewCodigoUsuario("")
        setNewNomeArquivo("")
        setNewChaveLocalizacao("")
        setNewCodigoEstado("pendente")
        setOpen(false)
        onSaveSuccess()
      } else {
        const errData = await response.json()
        alert(`Erro ao salvar: ${errData.detail || "Erro desconhecido"}`)
      }
    } catch (error) {
      console.error("Erro ao enviar dados da nova operação:", error)
      alert("Erro ao enviar dados. Verifique a conexão com o servidor.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <DialogRoot open={open} onOpenChange={(e) => setOpen(e.open)}>
      <DialogTrigger asChild>
        <Button bg="#ffffff" color="#000000" _hover={{ bg: "#dddddd" }} size="sm" px="6" fontWeight="bold">
          Nova Operação
        </Button>
      </DialogTrigger>
      <DialogContent bg="#0a0a0a" border="1px solid #222" color="#fff" borderRadius="lg">
        <DialogHeader>
          <Flex align="center" justify="space-between" width="100%" pr="6">
            <DialogTitle fontWeight="bold" fontSize="lg">Cadastrar Nova Operação</DialogTitle>
            <Button
              size="xs"
              variant="outline"
              borderColor="#333"
              color="#aaa"
              _hover={{ bg: "#222", color: "#fff" }}
              onClick={handleAutoFill}
            >
              Gerar Dados
            </Button>
          </Flex>
        </DialogHeader>
        <DialogBody pb="6">
          <VStack gap="4" align="stretch">
            <Field label="Código do Usuário" required>
              <Input
                placeholder="Ex: user-abc"
                value={newCodigoUsuario}
                onChange={(e) => setNewCodigoUsuario(e.target.value)}
                bg="#000"
                borderColor="#333"
                color="#fff"
                _focus={{ borderColor: "#ffffff", boxShadow: "none" }}
              />
            </Field>

            <Field label="Nome do Arquivo" required>
              <Input
                placeholder="Ex: relatorio_vendas.csv"
                value={newNomeArquivo}
                onChange={(e) => setNewNomeArquivo(e.target.value)}
                bg="#000"
                borderColor="#333"
                color="#fff"
                _focus={{ borderColor: "#ffffff", boxShadow: "none" }}
              />
            </Field>

            <Field label="Chave de Localização (S3)" required>
              <Input
                placeholder="Ex: s3://bucket-operacoes/relatorio_vendas.csv"
                value={newChaveLocalizacao}
                onChange={(e) => setNewChaveLocalizacao(e.target.value)}
                bg="#000"
                borderColor="#333"
                color="#fff"
                _focus={{ borderColor: "#ffffff", boxShadow: "none" }}
              />
            </Field>

            <Field label="Estado Inicial">
              <NativeSelect.Root size="sm" variant="outline" color="#fff" borderColor="#333">
                <NativeSelect.Field
                  value={newCodigoEstado}
                  onChange={(e) => setNewCodigoEstado(e.target.value)}
                  bg="#000"
                >
                  <option value="pendente" style={{ background: '#000' }}>Pendente</option>
                  <option value="processando" style={{ background: '#000' }}>Processando</option>
                  <option value="concluido" style={{ background: '#000' }}>Concluído</option>
                  <option value="falha" style={{ background: '#000' }}>Falha</option>
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Field>
          </VStack>
        </DialogBody>
        <DialogFooter borderTop="1px solid #222" pt="4">
          <DialogActionTrigger asChild>
            <Button variant="outline" borderColor="#333" color="#fff" _hover={{ bg: "#222" }} size="sm">
              Cancelar
            </Button>
          </DialogActionTrigger>
          <Button
            bg="#ffffff"
            color="#000000"
            _hover={{ bg: "#dddddd" }}
            size="sm"
            onClick={handleSubmitNewRecord}
            loading={isSaving}
            px="6"
          >
            Salvar
          </Button>
        </DialogFooter>
        <DialogCloseTrigger />
      </DialogContent>
    </DialogRoot>
  )
}
