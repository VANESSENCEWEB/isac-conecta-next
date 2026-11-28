import ConfirmarTelefone from '@/components/ConfirmarTelefone'

export const metadata = { title: 'Confirme seu WhatsApp · ISAC Conecta' }

// Página do servidor só com o título da aba. A tela (sessão, código, WhatsApp) é 'use client'.
export default function PaginaConfirmarTelefone() {
  return <ConfirmarTelefone />
}
