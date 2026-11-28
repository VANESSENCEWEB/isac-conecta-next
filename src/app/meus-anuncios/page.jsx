import MeusAnuncios from '@/components/MeusAnuncios'

export const metadata = { title: 'Meus anúncios · ISAC Conecta' }

// A página é do servidor (só o título da aba). A lista vem do useQuery, no navegador.
export default function PaginaMeusAnuncios() {
  return <MeusAnuncios />
}
