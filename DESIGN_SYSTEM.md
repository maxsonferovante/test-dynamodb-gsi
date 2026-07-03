# Guia do Design System e Especificações Visuais

Este documento serve como referência técnica de design, tipografia, cores, padrões de layout e ferramentas para futuras implementações no ecossistema da aplicação. O design foi inspirado na estética minimalista "high-contrast dark mode" oficial do Next.js Docs (`nextjs.org/docs`).

---

## 1. Paleta de Cores (Color Palette)

A paleta de cores adota uma abordagem minimalista de alto contraste voltada para interfaces escuras (Dark Mode premium).

| Elemento UI | Cor Hexadecimal | Descrição |
| :--- | :--- | :--- |
| **Background Principal** | `#000000` | Preto absoluto para profundidade e economia de energia. |
| **Superfícies / Cards** | `#0a0a0a` | Cinza ultra-escuro para delimitar seções principais. |
| **Cabeçalhos de Tabela / Rodapés** | `#111111` | Cinza escuro para contraste sutil de profundidade. |
| **Bordas Primárias** | `#222222` | Bordas finas de seções e caixas. |
| **Bordas Secundárias / Inputs** | `#333333` | Bordas de campos de entrada e seletores. |
| **Texto Principal** | `#ffffff` | Branco total para alta legibilidade. |
| **Texto Secundário** | `#888888` | Cinza médio para descrições e títulos secundários. |
| **Sub-textos / Detalhes** | `#555555` | Cinza escuro para hashes e pequenos rótulos. |

### Cores de Estado (Badges de Status)
As cores dos estados das operações seguem a paleta padrão do Chakra UI v3 em modo sólido:
* **`pendente`**: `orange` (Laranja - Indica espera/fila)
* **`processando`**: `blue` (Azul - Indica atividade em andamento)
* **`concluido`**: `green` (Verde - Indica sucesso)
* **`falha`**: `red` (Vermelho - Indica erro)

---

## 2. Tipografia (Typography)

* **Fonte Principal**: `Inter, system-ui, sans-serif` (Carregada para legibilidade e visual corporativo).
* **Fonte Monofônica**: `monospace` (Utilizada para UUIDs, hashes criptográficos e identificadores físicos).
* **Escala de Tamanhos & Pesos**:
  - Títulos Principais: `Heading size="xl"` (`fontWeight="extrabold"`, `letterSpacing="-0.04em"`).
  - Títulos de Seção / Modais: `DialogTitle size="md"` (`fontWeight="bold"`).
  - Corpo da Tabela / Textos Gerais: `fontSize="sm"` ou `fontSize="xs"` (`fontWeight="medium"`).
  - Hashes / Metadados: `fontSize="10px"`.

---

## 3. Diretrizes de Layout e Componentes

* **Largura Máxima**: O contêiner de conteúdo principal é limitado a `maxW="7xl"` (`Container`) para evitar esticamento excessivo em monitores ultra-wide.
* **Cantos Arredondados**: Padronizado em `borderRadius="lg"` (arredondado suave e moderno).
* **Bordas Suaves**: Uso de `border="1px solid #222"` para dar contorno sem poluir visualmente a tela.
* **Tabelas com Rolagem Interna**:
  - Altura máxima: `maxH="550px"`
  - Comportamento: Cabeçalho com `position="sticky" top="0"` para manter o cabeçalho fixo durante a rolagem vertical.
* **Campos de Entrada (Inputs/Selects)**:
  - Fundo `#000` (preto absoluto) com borda `#333`.
  - Ao focar (`_focus`), a borda muda para `#ffffff` com `boxShadow="none"`.

---

## 4. Bibliotecas e Frameworks Utilizados

### Frontend
* **Next.js v16 (Turbopack)**: Framework React com exportação estática (`output: "export"`) para ser servido diretamente pelo FastAPI.
* **Chakra UI v3**: Biblioteca de componentes utilitários de estilo.
  - *Composições Utilizadas*:
    - `Dialog` (Modal de cadastro de nova operação).
    - `Field` (Gerenciador de formulário, labels e mensagens de erro).
    - `CloseButton` (Botão com ícone para fechar diálogos).

### Backend
* **FastAPI**: Framework web síncrono/assíncrono em Python 3.14.
* **aioboto3**: Driver assíncrono para comunicação nativa com o DynamoDB.
* **cryptography**: Biblioteca para segurança e encriptação simétrica Fernet.

---

## 5. Servidores MCP Utilizados no Desenvolvimento

Durante a concepção e implementação deste projeto, os seguintes servidores MCP (Model Context Protocol) foram utilizados para garantir a qualidade do código:
* **`chakra-ui`**: MCP dedicado para consulta à API do Chakra UI v3, importação de componentes compostos e validação de propriedades (como estruturas do `DialogRoot` e componentes do v2 para o v3).
* **`modern-web-guidance`**: MCP de suporte com boas práticas modernas de desenvolvimento cliente-servidor, otimização de LCP/INP e exportação estática de Single Page Applications (SPAs).

---

## 6. Template de Referência de Componente (CSS-in-JS com Chakra UI v3)

Abaixo está um exemplo de estrutura em TypeScript/React respeitando o guia de estilos do projeto:

```tsx
import { Box, Flex, Heading, Text, Button } from "@chakra-ui/react"

export default function ExemploCard() {
  return (
    <Box 
      bg="#0a0a0a" 
      border="1px solid #222" 
      borderRadius="lg" 
      p="6"
    >
      <Flex align="center" justify="space-between">
        <Box>
          <Heading size="md" fontWeight="bold" color="#fff" mb="1">
            Título do Módulo
          </Heading>
          <Text fontSize="sm" color="#888">
            Este é um texto de descrição secundária.
          </Text>
        </Box>
        <Button 
          bg="#fff" 
          color="#000" 
          _hover={{ bg: "#ddd" }} 
          size="sm"
          fontWeight="bold"
        >
          Ação Principal
        </Button>
      </Flex>
    </Box>
  )
}
```
