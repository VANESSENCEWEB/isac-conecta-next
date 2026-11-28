import { Suspense } from 'react'
import MeuAnuncio from '@/components/MeuAnuncio'

export const metadata = { title: 'Meu anúncio · ISAC Conecta' }

// Rota dinâmica: /meus-anuncios/<id>. Mesma ideia do /anuncio/[id]: com o cacheComponents
// ligado, o params só é lido dentro de um <Suspense>.
export default function PaginaMeuAnuncio({ params }) {
  return (
    <Suspense fallback={<main className="meus"><p aria-busy="true">Carregando…</p></main>}>
      <ConteudoMeuAnuncio params={params} />
    </Suspense>
  )
}

// Lê o id e entrega para a tela, que busca o anúncio com o TanStack Query.
async function ConteudoMeuAnuncio({ params }) {
  const { id } = await params

  return <MeuAnuncio id={id} />
}
