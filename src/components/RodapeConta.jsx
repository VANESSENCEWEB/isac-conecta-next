'use client'

import Link from 'next/link'
import { useSessaoStore } from '@/store/useSessaoStore'
import useSairDaConta from '@/hooks/useSairDaConta'

// Links de quem não entrou na conta.
const LINKS_DO_VISITANTE = [
  { rotulo: 'Entrar', para: '/entrar' },
  { rotulo: 'Esqueci minha senha', para: '/recuperar-senha' },
  { rotulo: 'Meus anúncios', para: '/meus-anuncios' },
]

// Links de quem já entrou. A equipe (moderador) ganha também o atalho das categorias.
const LINKS_DE_QUEM_ENTROU = [
  { rotulo: 'Meus anúncios', para: '/meus-anuncios' },
  { rotulo: 'Favoritos', para: '/favoritos' },
  { rotulo: 'Publicar anúncio', para: '/publicar' },
]

// Coluna "Sua conta" do rodapé. É a única parte do rodapé que depende de quem está logado,
// por isso é um Client Component separado (lê a sessão do Zustand) e o resto do rodapé
// continua Server Component.
// Recebe indice: a posição da coluna, usada no id do título (aria-labelledby).
// Devolve a coluna com os links certos para visitante ou para quem entrou.
export default function RodapeConta({ indice }) {
  const conta = useSessaoStore((estado) => estado.conta)
  const carregando = useSessaoStore((estado) => estado.carregando)
  const { saindo, aoSair } = useSairDaConta()

  const idDoTitulo = `rodape-coluna-${indice}`
  const entrou = Boolean(conta)

  let links = LINKS_DO_VISITANTE
  if (entrou) {
    links = conta.papel === 'moderador'
      ? [...LINKS_DE_QUEM_ENTROU, { rotulo: 'Gerenciar categorias', para: '/categorias' }]
      : LINKS_DE_QUEM_ENTROU
  }

  return (
    <div className="rodape__coluna">
      <p className="rodape__titulo" id={idDoTitulo}>
        Sua conta
      </p>
      {/* Enquanto o Supabase não responde, não mostra nada: assim quem já entrou não vê "Entrar" piscar. */}
      {carregando ? null : (
        <ul aria-labelledby={idDoTitulo}>
          {links.map((link) => (
            <li key={link.para}>
              <Link href={link.para}>{link.rotulo}</Link>
            </li>
          ))}
          {entrou ? (
            <li>
              <button type="button" className="rodape__sair" onClick={aoSair} disabled={saindo}>
                {saindo ? 'Saindo…' : 'Sair da conta'}
              </button>
            </li>
          ) : null}
        </ul>
      )}
    </div>
  )
}
