// =============================================================================
// CONTATO COM A EQUIPE DO ISAC
// Veio do utils/contatoIsac.js do PI (só a leitura; os links de "rever a decisão"
// voltam junto com o Meus anúncios, se precisar).
// O WhatsApp e o e-mail oficiais vêm das variáveis NEXT_PUBLIC_ISAC_WHATSAPP e
// NEXT_PUBLIC_ISAC_EMAIL (no .env.local e na Vercel). No PI eram VITE_ISAC_...
// São contatos públicos do Instituto, então podem ficar no site.
// =============================================================================

// Lê o contato oficial do ISAC.
// Recebe as variáveis { ISAC_WHATSAPP, ISAC_EMAIL } (quem lê do .env é src/dados/contatoIsac.js).
// Devolve { whatsapp, email }: o WhatsApp só com números, com 55; vazios se não houver.
export function lerContatoDoIsac(variaveis = {}) {
  let whatsapp = String(variaveis.ISAC_WHATSAPP || '').replace(/\D/g, '')

  if (whatsapp.length === 10 || whatsapp.length === 11) {
    whatsapp = `55${whatsapp}`
  }

  const email = String(variaveis.ISAC_EMAIL || '').trim()

  return {
    whatsapp: whatsapp.length >= 12 && whatsapp.length <= 13 ? whatsapp : '',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '',
  }
}
