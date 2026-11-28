'use client'

import Link from 'next/link'
import Alerta from './Alerta.jsx'
import CardDestaque from './CardDestaque.jsx'
import CarrosselDestaque from './CarrosselDestaque.jsx'
import { TituloDestaque } from './SecaoDestaques.jsx'
import { useDestaques } from '@/hooks/useAnuncios'
import { useFavoritos } from '@/hooks/useFavoritos'
import './Destaques.css'

// =============================================================================
// DESTAQUES (/destaques): a exibição da terceira entidade
// No PI os destaques eram só o carrossel da vitrine. Aqui eles ganharam uma página:
// o mesmo carrossel em cima e, embaixo, todos eles em grade, com até quando vale.
// Os dados vêm do useDestaques (useQuery), a mesma chave do carrossel da vitrine,
// então vindo da vitrine a página abre na hora. O coração usa o useFavoritos.
// Quem dá o destaque é a equipe do ISAC (no PI, tela Selos e destaques): aqui só exibe.
// =============================================================================

// Escreve até quando o destaque vale: "até 25/12".
// Recebe a data (texto ISO). Devolve o texto, ou vazio.
function textoDoPrazo(destaqueAte) {
  const fim = new Date(destaqueAte)

  if (Number.isNaN(fim.getTime())) {
    return ''
  }

  return `Em destaque até ${fim.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`
}

// Página Destaques.
// Não recebe propriedades.
// Devolve o topo, o carrossel e a grade.
export default function Destaques() {
  const { data: destaques = [], isPending, error, refetch } = useDestaques()
  const { estaFavorito, alternarFavorito, erroFavoritos } = useFavoritos()

  return (
    <main className="destaques">
      <header className="destaques__topo">
        <TituloDestaque nivel="h1" id="titulo-destaques" />
        <p>
          Anúncios que a equipe do ISAC colocou em evidência: aparecem primeiro na vitrine e ficam aqui juntos
          até o prazo acabar.
        </p>
      </header>

      {erroFavoritos ? (
        <Alerta tipo="erro" titulo="Não deu para salvar">
          {erroFavoritos}
        </Alerta>
      ) : null}

      {isPending ? <p className="destaques__aviso">Carregando os destaques…</p> : null}

      {error ? (
        <div className="destaques__aviso" role="alert">
          <p>{error.message}</p>
          <button className="destaques__ver-todos" type="button" onClick={() => refetch()}>
            Tentar de novo
          </button>
        </div>
      ) : null}

      {!isPending && !error && destaques.length === 0 ? (
        <div className="destaques__vazio">
          <h2>Nenhum destaque no ar agora</h2>
          <p>Enquanto isso, veja tudo o que o bairro está anunciando.</p>
          <Link className="botao botao--primario" href="/">
            Ir para a vitrine
          </Link>
        </div>
      ) : null}

      {destaques.length > 0 ? (
        <>
          <section className="destaques-secao" aria-label="Carrossel dos destaques">
            <CarrosselDestaque anuncios={destaques} estaFavorito={estaFavorito} onFavoritar={alternarFavorito} />
          </section>

          <section aria-labelledby="titulo-todos-destaques">
            <h2 id="titulo-todos-destaques" className="destaques__subtitulo">
              Todos os destaques ({destaques.length})
            </h2>
            <ul className="destaques__grade">
              {destaques.map((anuncio) => (
                <li key={anuncio.id}>
                  <CardDestaque
                    anuncio={anuncio}
                    favorito={estaFavorito(anuncio.id)}
                    onFavoritar={alternarFavorito}
                  />
                  <p className="destaques__prazo">{textoDoPrazo(anuncio.destaqueAte)}</p>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </main>
  )
}
