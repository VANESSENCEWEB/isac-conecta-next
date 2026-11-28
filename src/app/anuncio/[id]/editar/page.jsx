import { Suspense } from 'react'
import EditarAnuncio from '@/components/EditarAnuncio'

export const metadata = { title: 'Editar anúncio · ISAC Conecta' }

// Rota dinâmica dentro de outra: /anuncio/<id>/editar.
// Mesma ideia do /anuncio/[id]: o params só é lido dentro do <Suspense>.
export default function PaginaEditarAnuncio({ params }) {
  return (
    <Suspense fallback={<main className="meus"><p aria-busy="true">Carregando…</p></main>}>
      <ConteudoEditar params={params} />
    </Suspense>
  )
}

// Lê o id e entrega para o formulário, que busca o anúncio com o TanStack Query.
async function ConteudoEditar({ params }) {
  const { id } = await params

  return <EditarAnuncio id={id} />
}
