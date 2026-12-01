'use client'

import Link from 'next/link'
import Alerta from './Alerta.jsx'
import CardAnuncio from './CardAnuncio.jsx'
import { useAnunciosFavoritos } from '@/hooks/useAnunciosFavoritos'
import { useFavoritos } from '@/hooks/useFavoritos'
import './MeusFavoritos.css'

// =============================================================================
// MEUS FAVORITOS (/favoritos): os anúncios que a pessoa marcou com o coração
//   • TanStack Query: o useFavoritos (useQuery) dá os ids salvos; o useAnunciosFavoritos
//     (useQuery) busca esses anúncios; o coração é o useMutation do useFavoritos.
//   • Atualização otimista: ao tirar o coração, o id sai da lista na hora,
//     e o card some sem esperar o banco.
//   • Next Router: rota nova /favoritos e o <Link> "Ver a vitrine".
// =============================================================================

// Página Meus favoritos.
// Não recebe propriedades.
// Devolve o topo, os avisos e a grade de cards.
export default function MeusFavoritos() {
  const { ids, estaFavorito, alternarFavorito, erroFavoritos } = useFavoritos()
  const { data: anuncios = [], isPending, error, refetch, isFetching } = useAnunciosFavoritos(ids)

  // Sem ids a consulta não roda e o isPending fica true para sempre: por isso este teste vem antes.
  const semFavoritos = ids.length === 0

  // Só mostra quem ainda está nos ids: o card some na hora, antes da busca nova terminar.
  const visiveis = anuncios.filter((anuncio) => ids.includes(anuncio.id))

  return (
    <main className="favoritos">
      <header className="favoritos__topo">
        <h1 className="favoritos__titulo">Meus favoritos</h1>
        <p>Os anúncios que você marcou com o coração. Toque no coração de novo para tirar da lista.</p>
      </header>

      {erroFavoritos ? (
        <Alerta tipo="erro" titulo="Não deu para salvar">
          {erroFavoritos}
        </Alerta>
      ) : null}

      {semFavoritos ? (
        <div className="favoritos__vazio">
          <h2>Você ainda não tem favoritos</h2>
          <p>Toque no coração de um anúncio da vitrine para guardar ele aqui.</p>
          <Link className="botao botao--primario" href="/">
            Ver a vitrine
          </Link>
        </div>
      ) : null}

      {!semFavoritos && isPending ? <p className="favoritos__aviso">Carregando seus favoritos…</p> : null}

      {!semFavoritos && error ? (
        <div className="favoritos__aviso" role="alert">
          <p>{error.message}</p>
          <button className="favoritos__tentar" type="button" onClick={() => refetch()}>
            Tentar de novo
          </button>
        </div>
      ) : null}

      {/* Tem ids mas nenhum anúncio voltou: os salvos foram encerrados ou apagados. */}
      {!semFavoritos && !isPending && !error && visiveis.length === 0 && !isFetching ? (
        <div className="favoritos__vazio">
          <h2>Seus favoritos saíram do ar</h2>
          <p>Os anúncios que você salvou foram encerrados. Veja o que tem de novo no bairro.</p>
          <Link className="botao botao--primario" href="/">
            Ver a vitrine
          </Link>
        </div>
      ) : null}

      {!semFavoritos && visiveis.length > 0 ? (
        <section aria-labelledby="titulo-lista-favoritos" aria-busy={isFetching}>
          <h2 id="titulo-lista-favoritos" className="favoritos__subtitulo">
            {visiveis.length === 1 ? '1 anúncio salvo' : `${visiveis.length} anúncios salvos`}
          </h2>
          <ul className="favoritos__grade">
            {visiveis.map((anuncio) => (
              <li key={anuncio.id}>
                <CardAnuncio
                  anuncio={anuncio}
                  favorito={estaFavorito(anuncio.id)}
                  onFavoritar={() => alternarFavorito(anuncio.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  )
}
