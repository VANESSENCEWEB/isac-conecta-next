'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listarAnunciosPorIds } from '@/services/anuncios'
import { CHAVE_ANUNCIOS } from './useAnuncios'

// Busca os anúncios da página Meus favoritos (/favoritos).
// Recebe a lista de ids salvos (vem do useFavoritos).
// Devolve o resultado do useQuery: { data, isPending, isError, error, refetch, isFetching }.
// Os ids entram na chave: tirou um coração, a chave muda e a lista é buscada de novo.
// A chave começa com ['anuncios'], então editar ou apagar um anúncio também atualiza esta página.
// enabled: sem ids não há o que buscar (a tela mostra "nenhum favorito").
// keepPreviousData: enquanto a lista nova não chega, a antiga continua na tela.
export function useAnunciosFavoritos(ids) {
  return useQuery({
    queryKey: [...CHAVE_ANUNCIOS, 'favoritos', ids],
    queryFn: () => listarAnunciosPorIds(ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
  })
}
