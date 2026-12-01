'use client'

import { useEffect } from 'react'
import '@/components/EstadosDaPagina.css'

export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="estado" role="alert">
      <p className="estado_codigo" aria-hidden="true">
        Ops!
      </p>
      <h1>Algo deu errado</h1>
      <p>Não foi possível carregar esta página. Tente novamente.</p>
      <button className="estado_botao" type="button" onClick={reset}>
        Tentar de novo
      </button>
    </main>
  )
}
