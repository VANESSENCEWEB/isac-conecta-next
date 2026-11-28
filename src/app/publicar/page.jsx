import Publicar from '@/components/Publicar'

export const metadata = { title: 'Publicar anúncio · ISAC Conecta' }

// A página em si é do servidor (só o título da aba). Tudo o que muda na tela,
// a sessão, a IA e o envio, fica no componente Publicar, que é 'use client'.
export default function PaginaPublicar() {
  return <Publicar />
}
