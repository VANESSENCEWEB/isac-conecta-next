'use client'

import { useQuery } from '@tanstack/react-query'
import { buscarConfirmacaoDoTelefone } from '@/services/telefone'
import { useSessaoStore } from '@/store/useSessaoStore'

// Chave no cache. Leva o id da conta: trocar de conta não mistura as respostas.
export function chaveDaConfirmacao(pessoaId) {
  return ['telefone-confirmado', pessoaId]
}

// Hook: o telefone de quem está logado já está confirmado?
// No PI era useEffect + useState + um "visibilitychange" para conferir de novo quando a
// pessoa voltava do WhatsApp. Agora o useQuery faz as duas coisas:
//   • busca ao abrir a tela;
//   • refetchOnWindowFocus: confere de novo quando a aba volta a ficar na frente.
// staleTime 0: a resposta "não confirmado" nunca é tratada como nova; voltou, pergunta.
// Não recebe argumentos.
// Devolve { carregando, confirmado, telefone, erro, conferir }.
//   conferir: pergunta ao banco de novo (botão "Já enviei, conferir"). Devolve a resposta.
export function useConfirmacaoTelefone() {
  const pessoaId = useSessaoStore((estado) => estado.conta?.id || null)

  const { data, isPending, refetch } = useQuery({
    queryKey: chaveDaConfirmacao(pessoaId),
    queryFn: buscarConfirmacaoDoTelefone,
    enabled: Boolean(pessoaId),
    staleTime: 0,
    refetchOnWindowFocus: true,
  })

  // Pergunta de novo e devolve só a resposta (o PI devolvia a resposta direto).
  async function conferir() {
    const { data: resposta } = await refetch()
    return resposta || { confirmado: false, telefone: '', erro: 'Não foi possível conferir o seu telefone agora.' }
  }

  return {
    carregando: isPending,
    confirmado: data?.confirmado ?? false,
    telefone: data?.telefone ?? '',
    erro: data?.erro ?? '',
    conferir,
  }
}
