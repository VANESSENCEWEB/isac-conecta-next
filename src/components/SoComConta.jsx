'use client'

import EntreParaPublicar from './EntreParaPublicar.jsx'
import { useSessaoStore } from '@/store/useSessaoStore'
import './Conta.css'

// Guarda de tela: só mostra o conteúdo para quem entrou.
// No PI era a RotaProtegida (React Router). Quem protege de verdade é o RLS do banco;
// esta guarda só evita mostrar uma tela vazia ou um erro para o visitante.
// Recebe o conteúdo (children).
// Devolve "Abrindo sua conta…", o convite para entrar, ou o conteúdo.
export default function SoComConta({ children }) {
  const conta = useSessaoStore((estado) => estado.conta)
  const carregando = useSessaoStore((estado) => estado.carregando)

  if (carregando) {
    return (
      <main className="aguardando-conta">
        <p>Abrindo sua conta…</p>
      </main>
    )
  }

  if (!conta) {
    return <EntreParaPublicar />
  }

  return children
}
