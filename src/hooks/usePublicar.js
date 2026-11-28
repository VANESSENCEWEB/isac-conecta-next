'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CHAVE_ANUNCIOS } from '@/hooks/useAnuncios'
import { classificarTexto } from '@/services/ia'
import { criarAnuncios } from '@/services/publicar'
import { buscarMinhaSuspensao } from '@/services/usuarios'
import { useSessaoStore } from '@/store/useSessaoStore'

// =============================================================================
// HOOKS DO PUBLICAR: o que a tela /publicar pede ao servidor.
//   • useMinhaSuspensao  → useQuery: a conta está suspensa? (RN10)
//   • useClassificarTexto → useMutation: manda o texto para a IA (Edge Function).
//   • usePublicarAnuncios → useMutation: grava os anúncios como pendentes.
// No PI tudo isso era await direto dentro da página, com vários useState de
// "enviando" e "erro". O useMutation já entrega isPending, error e data.
// =============================================================================

// Chave dos anúncios da própria pessoa (a tela Meus anúncios vai usar a mesma).
export function chaveDosMeusAnuncios(pessoaId) {
  return ['meus-anuncios', pessoaId]
}

// A suspensão da conta logada.
// Não recebe argumentos.
// Devolve { suspensa, ate, motivo } quando a conta está suspensa, ou null.
export function useMinhaSuspensao() {
  const pessoaId = useSessaoStore((estado) => estado.conta?.id || null)

  const { data } = useQuery({
    queryKey: ['suspensao', pessoaId],
    queryFn: buscarMinhaSuspensao,
    enabled: Boolean(pessoaId),
  })

  return data?.suspensa ? data : null
}

// Manda o texto para a IA.
// Não recebe argumentos.
// Devolve o useMutation. mutate(texto) ou mutate({ texto, forcarAnuncio }).
// Em data fica a resposta da IA; em error.message, a frase simples para a tela.
export function useClassificarTexto() {
  return useMutation({
    mutationFn: async (pedido) => {
      const { texto, forcarAnuncio = false } = typeof pedido === 'string' ? { texto: pedido } : pedido
      const resposta = await classificarTexto(texto, { forcarAnuncio })

      if (resposta.erro) {
        throw new Error(resposta.erro)
      }

      return resposta.resultado
    },
  })
}

// Grava os anúncios revisados (todos nascem pendentes, para a moderação).
// Não recebe argumentos.
// Devolve o useMutation. mutateAsync({ rascunhos, origem, textoColado }).
// Se der certo, devolve a lista dos anúncios enviados.
// Se falhar no meio, o erro leva junto os que JÁ foram (erro.anuncios), para a tela
// não esconder que uma parte chegou.
// Quando termina, invalida a vitrine e o Meus anúncios: as duas telas buscam de novo.
export function usePublicarAnuncios() {
  const clienteQuery = useQueryClient()
  const pessoaId = useSessaoStore((estado) => estado.conta?.id || null)

  return useMutation({
    mutationFn: async ({ rascunhos, origem, textoColado }) => {
      const gravacao = await criarAnuncios(rascunhos, { origem, textoColado })

      if (gravacao.erro) {
        const erro = new Error(gravacao.erro)
        erro.anuncios = gravacao.anuncios || []
        throw erro
      }

      return gravacao.anuncios
    },

    // Deu certo ou deu certo em parte: as listas mudaram.
    onSettled: () => {
      clienteQuery.invalidateQueries({ queryKey: CHAVE_ANUNCIOS })
      clienteQuery.invalidateQueries({ queryKey: chaveDosMeusAnuncios(pessoaId) })
    },
  })
}
