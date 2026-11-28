import { lerContatoDoIsac } from '@/utils/contatoIsac'

// O contato oficial do ISAC, lido das variáveis do .env.local (ou da Vercel).
// No Next, só variáveis que começam com NEXT_PUBLIC_ chegam ao navegador, e o nome
// precisa estar escrito por inteiro para o Next trocar pelo valor no build.
// Fica { whatsapp: '', email: '' } enquanto não estiverem preenchidas.
export const CONTATO_ISAC = lerContatoDoIsac({
  ISAC_WHATSAPP: process.env.NEXT_PUBLIC_ISAC_WHATSAPP,
  ISAC_EMAIL: process.env.NEXT_PUBLIC_ISAC_EMAIL,
})
