'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CHAVE_ANUNCIOS } from '@/hooks/useAnuncios'
import {
  buscarMeuAnuncio,
  encerrarAnuncio,
  excluirAnuncio,
  listarMeusAnuncios,
  salvarEdicao,
} from '@/services/meusAnuncios'
import { useSessaoStore } from '@/store/useSessaoStore'
import { ordenarMeusAnuncios } from '@/utils/meusAnuncios'

// =============================================================================
// HOOKS DE MEUS ANÚNCIOS: o CRUD com o TanStack Query.
//   • Create → usePublicarAnuncios (hooks/usePublicar.js)
//   • Read   → useMeusAnuncios (lista) e useMeuAnuncio (um)
//   • Update → useSalvarEdicao e useEncerrarAnuncio
//   • Delete → useExcluirAnuncio
// Toda mutação, quando termina, invalida as chaves: a lista, o anúncio aberto e a
// vitrine buscam de novo sozinhos. No PI cada tela fazia isso com um contador
// "recarregar" no useEffect.
// =============================================================================

// Chave dos anúncios da própria pessoa. Leva o id da conta: trocar de conta não mistura.
// Tudo de Meus anúncios fica debaixo dela, então invalidar ela atualiza lista e detalhe.
export function chaveDosMeusAnuncios(pessoaId) {
  return ['meus-anuncios', pessoaId]
}

// Lê o id de quem está logado (do Zustand).
function usePessoaId() {
  return useSessaoStore((estado) => estado.conta?.id || null)
}

// Depois de mudar um anúncio: Meus anúncios e a vitrine buscam de novo.
// Recebe o QueryClient e o id da conta. Devolve a Promise das duas invalidações.
function atualizarListas(clienteQuery, pessoaId) {
  return Promise.all([
    clienteQuery.invalidateQueries({ queryKey: chaveDosMeusAnuncios(pessoaId) }),
    clienteQuery.invalidateQueries({ queryKey: CHAVE_ANUNCIOS }),
  ])
}

// READ: todos os anúncios da pessoa, com o que pede ação (ajuste) primeiro.
// Não recebe argumentos. Devolve o useQuery ({ data, isPending, error... }).
export function useMeusAnuncios() {
  const pessoaId = usePessoaId()

  return useQuery({
    queryKey: [...chaveDosMeusAnuncios(pessoaId), 'lista'],
    queryFn: async () => ordenarMeusAnuncios(await listarMeusAnuncios()),
    enabled: Boolean(pessoaId),
  })
}

// READ: um anúncio da pessoa. Vindo da lista, ele já aparece na hora
// (initialData pega do cache da lista) e o banco confere em seguida.
// Recebe o id. Devolve o useQuery (data é o anúncio, ou null se não for dela).
export function useMeuAnuncio(id) {
  const pessoaId = usePessoaId()
  const clienteQuery = useQueryClient()

  return useQuery({
    queryKey: [...chaveDosMeusAnuncios(pessoaId), 'um', id],
    queryFn: () => buscarMeuAnuncio(id),
    enabled: Boolean(pessoaId),
    initialData: () =>
      clienteQuery
        .getQueryData([...chaveDosMeusAnuncios(pessoaId), 'lista'])
        ?.find((anuncio) => anuncio.id === id),
    // O que veio da lista conta como "velho": o useQuery busca de novo logo.
    initialDataUpdatedAt: 0,
  })
}

// UPDATE: salva a edição (e as fotos). O anúncio volta para "pendente".
// Não recebe argumentos. Devolve o useMutation: mutate({ id, formulario, fotosAntes, fotosQueFicam, fotosNovas }).
export function useSalvarEdicao() {
  const pessoaId = usePessoaId()
  const clienteQuery = useQueryClient()

  return useMutation({
    mutationFn: salvarEdicao,
    onSettled: () => atualizarListas(clienteQuery, pessoaId),
  })
}

// UPDATE (status): encerra o anúncio.
// Não recebe argumentos. Devolve o useMutation: mutate(id).
export function useEncerrarAnuncio() {
  const pessoaId = usePessoaId()
  const clienteQuery = useQueryClient()

  return useMutation({
    mutationFn: encerrarAnuncio,
    onSettled: () => atualizarListas(clienteQuery, pessoaId),
  })
}

// DELETE: exclui o anúncio de vez.
// Não recebe argumentos. Devolve o useMutation: mutate(id).
// Tira o anúncio da lista NA HORA (atualização otimista); se o banco recusar, ele volta.
export function useExcluirAnuncio() {
  const pessoaId = usePessoaId()
  const clienteQuery = useQueryClient()
  const chaveDaLista = [...chaveDosMeusAnuncios(pessoaId), 'lista']

  return useMutation({
    mutationFn: excluirAnuncio,

    onMutate: async (id) => {
      await clienteQuery.cancelQueries({ queryKey: chaveDaLista })
      const anterior = clienteQuery.getQueryData(chaveDaLista)
      clienteQuery.setQueryData(chaveDaLista, (lista) => lista?.filter((anuncio) => anuncio.id !== id))
      return { anterior }
    },

    onError: (_erro, _id, contexto) => {
      if (contexto?.anterior) {
        clienteQuery.setQueryData(chaveDaLista, contexto.anterior)
      }
    },

    // Atualiza a lista e a vitrine, menos a consulta do próprio anúncio apagado:
    // buscar ela de novo daria "não encontrado" na tela antes de voltar para a lista.
    onSettled: (_dados, _erro, id) =>
      Promise.all([
        clienteQuery.invalidateQueries({
          queryKey: chaveDosMeusAnuncios(pessoaId),
          predicate: (consulta) => !(consulta.queryKey[2] === 'um' && consulta.queryKey[3] === id),
        }),
        clienteQuery.invalidateQueries({ queryKey: CHAVE_ANUNCIOS }),
      ]),
  })
}
