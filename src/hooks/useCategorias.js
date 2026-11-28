'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CHAVE_ANUNCIOS } from '@/hooks/useAnuncios'
import {
  apagarCategoria,
  criarCategoria,
  ligarCategoria,
  listarCategorias,
  moverCategoria,
  renomearCategoria,
} from '@/services/categorias'

// Chave das categorias no cache do TanStack Query.
// Depois de criar, editar ou apagar uma categoria, o useMutation invalida esta chave
// e a lista se atualiza sozinha em todas as telas (a faixa da vitrine, o Publicar,
// o Editar anúncio e a própria tela Categorias).
export const CHAVE_CATEGORIAS = ['categorias']

// READ: busca as categorias com o TanStack Query.
// Não recebe argumentos.
// Devolve o resultado do useQuery: { data, isPending, isError, error, refetch, ... }.
// No PI isto era um useEffect + useState; o useQuery cuida sozinho de "carregando",
// do erro e do cache (trocar de tela e voltar não busca de novo por 1 minuto).
export function useCategorias() {
  return useQuery({
    queryKey: CHAVE_CATEGORIAS,
    queryFn: listarCategorias,
  })
}

// Monta um useMutation de categoria que, ao terminar, atualiza as categorias.
// Recebe a função do serviço e se a vitrine também precisa buscar de novo
// (ligar, desligar e apagar mudam quais anúncios aparecem).
// Devolve o useMutation.
function useMudarCategorias(funcao, { vitrineMuda = false } = {}) {
  const clienteQuery = useQueryClient()

  return useMutation({
    mutationFn: funcao,
    onSettled: () =>
      Promise.all([
        clienteQuery.invalidateQueries({ queryKey: CHAVE_CATEGORIAS }),
        vitrineMuda ? clienteQuery.invalidateQueries({ queryKey: CHAVE_ANUNCIOS }) : null,
      ]),
  })
}

// CREATE: mutate({ nome, slug }).
export function useCriarCategoria() {
  return useMudarCategorias(criarCategoria)
}

// UPDATE (nome): mutate({ id, nome }).
export function useRenomearCategoria() {
  return useMudarCategorias(renomearCategoria)
}

// UPDATE (ligar/desligar): mutate({ id, ativa }).
export function useLigarCategoria() {
  return useMudarCategorias(ligarCategoria, { vitrineMuda: true })
}

// UPDATE (ordem): mutate({ id, direcao }), com direcao -1 (sobe) ou 1 (desce).
export function useMoverCategoria() {
  return useMudarCategorias(moverCategoria)
}

// DELETE: mutate(id).
export function useApagarCategoria() {
  return useMudarCategorias(apagarCategoria, { vitrineMuda: true })
}
