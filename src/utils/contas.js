// =============================================================================
// CONTAS: a suspensão (regra pura, sem falar com o banco)
// Veio do utils/contas.js do PI. Lá o arquivo também tinha os prazos, os motivos e
// os links da tela Usuários da equipe, que ficou no PI. O banco confere de novo.
// =============================================================================

// Diz se a conta está suspensa agora.
// Recebe a data do fim da suspensão (texto ISO, "infinity" ou null) e "agora".
// Devolve true ou false.
export function estaSuspensa(suspensoAte, agora = new Date()) {
  if (!suspensoAte) {
    return false
  }

  if (suspensoAte === 'infinity') {
    return true
  }

  const fim = new Date(suspensoAte)
  return !Number.isNaN(fim.getTime()) && fim > agora
}

// Escreve até quando vai a suspensão: "até 02/11/2026" ou "sem prazo".
// Recebe a data do fim (texto ISO ou "infinity").
// Devolve o texto.
export function textoDaSuspensao(suspensoAte) {
  if (suspensoAte === 'infinity') {
    return 'sem prazo'
  }

  const fim = new Date(suspensoAte)

  if (Number.isNaN(fim.getTime())) {
    return ''
  }

  return `até ${fim.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
}
