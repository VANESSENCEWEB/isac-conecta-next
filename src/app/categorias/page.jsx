import ListaCategorias from '@/components/ListaCategorias'

export const metadata = { title: 'Categorias · ISAC Conecta' }

// A página é do servidor (só o título da aba). A lista e o CRUD da equipe
// ficam no ListaCategorias, que é 'use client' (useQuery e useMutation).
export default function PaginaCategorias() {
  return <ListaCategorias />
}
