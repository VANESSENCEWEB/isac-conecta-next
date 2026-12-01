import MeusFavoritos from '@/components/MeusFavoritos'
import SoComConta from '@/components/SoComConta'

export const metadata = { title: 'Meus favoritos · ISAC Conecta' }

// A página é do servidor (só o título da aba). Os favoritos vêm do useQuery, no navegador.
// SoComConta: o visitante vê o convite para entrar, e não uma lista vazia.
export default function PaginaFavoritos() {
  return (
    <SoComConta>
      <MeusFavoritos />
    </SoComConta>
  )
}
