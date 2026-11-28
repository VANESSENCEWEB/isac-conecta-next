// =============================================================================
// CONTATO COM A EQUIPE DO ISAC
// Veio do utils/contatoIsac.js do PI: a leitura do contato (Confirme seu WhatsApp)
// e os links de "Acha que foi um engano?" (Meus anúncios).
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

// Monta a mensagem de quem quer que a equipe reveja a decisão.
// Recebe o anúncio ({ id, titulo, status }).
// Devolve o texto, com um código curto para a equipe achar o anúncio.
export function mensagemDeRevisao(anuncio) {
  const codigo = String(anuncio.id || '').slice(0, 8).toUpperCase()
  const decisao = anuncio.status === 'recusado' ? 'a recusa' : 'o pedido de ajuste'

  return `Olá, equipe do ISAC! Publiquei o anúncio "${anuncio.titulo}" (código ${codigo}) e acho que ${decisao} foi um engano. Vocês podem rever, por favor?`
}

// Monta os links para falar com o ISAC sobre um anúncio.
// Recebe o anúncio e o contato (de lerContatoDoIsac).
// Devolve { whatsapp, email }: os links prontos, ou vazios quando o contato não existe.
export function linksDeRevisao(anuncio, contato) {
  const texto = mensagemDeRevisao(anuncio)

  return {
    whatsapp: contato.whatsapp ? `https://wa.me/${contato.whatsapp}?text=${encodeURIComponent(texto)}` : '',
    email: contato.email
      ? `mailto:${contato.email}?subject=${encodeURIComponent('Revisão de anúncio')}&body=${encodeURIComponent(texto)}`
      : '',
  }
}
