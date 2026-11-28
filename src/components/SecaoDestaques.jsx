'use client'

import Link from 'next/link'
import CarrosselDestaque from './CarrosselDestaque.jsx'
import { IconeEstrela, IconeSeta } from './Icones.jsx'
import { useDestaques } from '@/hooks/useAnuncios'
import { useFavoritos } from '@/hooks/useFavoritos'
import './Destaques.css'

// O título "Em destaque" com a medalha dourada (igual ao do PI).
// Recebe o nível do título (h1 na página /destaques, h2 na vitrine) e o id dele.
// Devolve o título.
export function TituloDestaque({ nivel = 'h2', id }) {
  const Titulo = nivel

  return (
    <Titulo id={id} className="destaques__titulo">
      {/* Medalha dourada com brilho (só enfeite, o leitor de tela lê "Em destaque"). */}
      <span className="destaques__estrela" aria-hidden="true">
        <IconeEstrela />
      </span>
      <span className="destaques__marca-texto">Em destaque</span>
    </Titulo>
  )
}

// Seção "Em destaque" da vitrine: o carrossel do PI e o "Ver todos" para /destaques.
// Não recebe propriedades.
// Devolve a seção, ou nada se não houver destaque no ar (como no PI).
export default function SecaoDestaques() {
  const { data: destaques = [] } = useDestaques()
  const { estaFavorito, alternarFavorito } = useFavoritos()

  if (destaques.length === 0) {
    return null
  }

  return (
    <section className="destaques-secao" aria-labelledby="titulo-destaques-vitrine">
      <div className="destaques__cabeca">
        <div className="destaques__cabeca-texto">
          <TituloDestaque id="titulo-destaques-vitrine" />
          <p>Escolhas populares da sua região</p>
        </div>
        <Link className="destaques__ver-todos" href="/destaques">
          Ver todos
          <IconeSeta />
        </Link>
      </div>
      <CarrosselDestaque anuncios={destaques} estaFavorito={estaFavorito} onFavoritar={alternarFavorito} />
    </section>
  )
}
