'use client'

import { useQuery } from '@tanstack/react-query'
import { slugsDasCategoriasLigadas } from '@/services/categorias'
import { CHAVE_CATEGORIAS } from '@/hooks/useCategorias'

// Hook com os slugs das categorias que a equipe deixou ligadas, na ordem da vitrine.
// No PI era um useEffect com uma variável guardando a resposta "uma vez só".
// Agora quem guarda é o cache do TanStack Query. A chave fica DENTRO de ['categorias'],
// então quando a tela Categorias (Dia 6) invalidar ['categorias'], esta lista também se atualiza.
// Não recebe argumentos.
// Devolve a lista de slugs, ou null enquanto carrega (ou se o banco não respondeu).
export function useCategoriasLigadas() {
  const { data } = useQuery({
    queryKey: [...CHAVE_CATEGORIAS, 'ligadas'],
    queryFn: slugsDasCategoriasLigadas,
  })

  return data ?? null
}
