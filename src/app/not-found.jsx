import Link from 'next/link'
import '@/components/EstadosDaPagina.css'

export const metadata = {
  title: 'Página não encontrada — ISAC Conecta',
}

export default function NaoEncontrada() {
  return (
    <main className="estado">
      <p className="estado_codigo">404</p>
      <h1>Página não encontrada</h1>
      <p>Essa página não está por aqui, mas você pode continuar descobrindo o que tem no bairro.</p>
      <Link className="estado_botao" href="/">
        Ver a vitrine
      </Link>
    </main>
  )
}
