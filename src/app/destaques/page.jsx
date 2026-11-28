import Destaques from '@/components/Destaques'

export const metadata = { title: 'Destaques · ISAC Conecta' }

// A página é do servidor (só o título da aba). Os destaques vêm do useQuery, no navegador.
export default function PaginaDestaques() {
  return <Destaques />
}
