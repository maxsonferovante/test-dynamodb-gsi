"use client"

import { useEffect, useState } from "react"
import { Box, VStack, Container } from "@chakra-ui/react"
import { Operacao } from "../types"
import Header from "../components/Header"
import FilterControls from "../components/FilterControls"
import OperacoesTable from "../components/OperacoesTable"

export default function Home() {
  const [items, setItems] = useState<Operacao[]>([])
  const [loading, setLoading] = useState(false)
  
  // Parametros de Paginação
  const [limit, setLimit] = useState(10)
  
  // Filtro Client-side (Usuário ou Nome de Arquivo)
  const [filterValue, setFilterValue] = useState("")
  
  // Resultados da busca pelo GSI no backend (caso o filtro local falhe)
  const [searchResults, setSearchResults] = useState<Operacao[]>([])
  const [searchingBackend, setSearchingBackend] = useState(false)
  
  // Paginação por Cursor
  const [history, setHistory] = useState<(string | null)[]>([null])
  const [currentPageIndex, setCurrentPageIndex] = useState(0)
  const [nextToken, setNextToken] = useState<string | null>(null)

  // Simulação de Usuário Logado (admin = Scan, outro = Query GSI)
  const [currentUser, setCurrentUser] = useState("admin")

  // Filtra itens na memória do client (Usuário ou Nome de Arquivo)
  const filteredItems = items.filter((item) => {
    if (!filterValue) return true
    const term = filterValue.toLowerCase()
    const matchUsuario = item.codigo_usuario?.toLowerCase().includes(term)
    const matchArquivo = item.nome_arquivo?.toLowerCase().includes(term)
    return matchUsuario || matchArquivo
  })

  // Se a busca local não trouxer nada, exibe o resultado da query do backend via GSIs
  const displayItems = filterValue && filteredItems.length === 0 ? searchResults : filteredItems

  // ORDENAÇÃO POR DATA DE CRIAÇÃO (Decrescente - Mais recentes primeiro)
  const sortedItems = [...displayItems].sort((a, b) => {
    return new Date(b.data_criacao).getTime() - new Date(a.data_criacao).getTime()
  })
  
  // API URL resolver para rodar local no Next dev ou servido pelo FastAPI
  const getApiUrl = () => {
    if (typeof window !== "undefined" && window.location.port === "3000") {
      return "http://localhost:8000"
    }
    return ""
  }

  // Executa busca no backend quando o filtro local não encontrar correspondências
  const fetchBackendSearch = async (val: string) => {
    setSearchingBackend(true)
    const baseUrl = getApiUrl()
    try {
      const response = await fetch(`${baseUrl}/api/operacoes/search?valor=${encodeURIComponent(val)}`)
      if (response.ok) {
        const data = await response.json()
        setSearchResults(data.items || [])
      } else {
        setSearchResults([])
      }
    } catch (e) {
      console.error("Erro na busca do backend:", e)
      setSearchResults([])
    } finally {
      setSearchingBackend(false)
    }
  }

  // Efeito de Debounce para busca no backend
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (filterValue && filteredItems.length === 0) {
        fetchBackendSearch(filterValue)
      } else {
        setSearchResults([])
      }
    }, 400)

    return () => clearTimeout(delayDebounce)
  }, [filterValue, items])

  const fetchData = async (token: string | null) => {
    setLoading(true)
    const baseUrl = getApiUrl()
    let url = `${baseUrl}/api/operacoes?limit=${limit}&usuario=${currentUser}`
    
    if (token) {
      url += `&next_token=${token}`
    }
    
    try {
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error("Erro na resposta do servidor")
      }
      const data = await response.json()
      
      setItems(data.items || [])
      setNextToken(data.next_token || null)
      
      // Se obtivemos um novo next_token e estamos na última página conhecida, adicionamos ao histórico
      if (data.next_token && currentPageIndex === history.length - 1) {
        setHistory(prev => [...prev, data.next_token])
      }
    } catch (error) {
      console.error("Erro ao buscar dados:", error)
    } finally {
      setLoading(false)
    }
  }

  // Executa ao montar, quando o limit muda ou usuário altera
  useEffect(() => {
    handleResetAndSearch()
  }, [limit, currentUser])

  const handleResetAndSearch = () => {
    setHistory([null])
    setCurrentPageIndex(0)
    fetchData(null)
  }

  const handleNextPage = () => {
    if (currentPageIndex < history.length - 1 || nextToken) {
      const nextPageIndex = currentPageIndex + 1
      const nextTok = history[nextPageIndex]
      
      setCurrentPageIndex(nextPageIndex)
      fetchData(nextTok)
    }
  }

  const handlePrevPage = () => {
    if (currentPageIndex > 0) {
      const prevPageIndex = currentPageIndex - 1
      const prevTok = history[prevPageIndex]
      
      setCurrentPageIndex(prevPageIndex)
      fetchData(prevTok)
    }
  }

  const handleStatusChange = async (item: Operacao, newStatus: string) => {
    const baseUrl = getApiUrl()
    try {
      const response = await fetch(`${baseUrl}/api/operacoes/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          identificador_operacao: item.identificador_operacao,
          data_criacao: item.data_criacao,
          codigo_estado: newStatus,
        }),
      })
      
      if (response.ok) {
        setItems(prev =>
          prev.map(i =>
            i.identificador_operacao === item.identificador_operacao && i.data_criacao === item.data_criacao
              ? { ...i, codigo_estado: newStatus }
              : i
          )
        )
      } else {
        alert("Erro ao atualizar o status.")
      }
    } catch (error) {
      console.error("Erro de rede ao atualizar status:", error)
    }
  }

  return (
    <Box minH="100vh" bg="#000000" color="#ffffff" fontFamily="Inter, system-ui, sans-serif">
      <Container maxW="7xl" py="10">
        <VStack gap="8" align="stretch">
          <Header
            onSaveSuccess={handleResetAndSearch}
            getApiUrl={getApiUrl}
            currentUser={currentUser}
            setCurrentUser={setCurrentUser}
          />
          
          <FilterControls
            filterValue={filterValue}
            setFilterValue={setFilterValue}
            limit={limit}
            setLimit={setLimit}
          />
          
          <OperacoesTable
            sortedItems={sortedItems}
            loading={loading}
            searchingBackend={searchingBackend}
            currentPageIndex={currentPageIndex}
            nextToken={nextToken}
            itemsLength={items.length}
            handleStatusChange={handleStatusChange}
            handlePrevPage={handlePrevPage}
            handleNextPage={handleNextPage}
          />
        </VStack>
      </Container>
    </Box>
  )
}
