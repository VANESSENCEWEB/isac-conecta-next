import { tirarAcentos } from '@/utils/converterAnuncio'

// =============================================================================
// CATEGORIAS: regras puras do formulário da equipe (sem falar com o banco).
// O banco confere de novo: slug só com letras de a a z, nome de 2 a 30 letras,
// slug e nome sem repetir (supabase/migrations/001_tabelas.sql do PI).
// =============================================================================

export const LIMITE_DO_NOME = 30

// Monta o slug (o pedaço da categoria no endereço e no filtro) a partir do nome.
// Recebe o nome ("Pets & Cia"). Devolve só letras minúsculas, sem acento ("petscia").
export function slugDaCategoria(nome) {
  return tirarAcentos(nome).replace(/[^a-z]/g, '')
}

// Confere o nome antes de mandar para o banco.
// Recebe o nome digitado e a lista atual (para não repetir).
// Recebe também o id da categoria que está sendo renomeada (ela não conta como repetida).
// Devolve a frase do problema, ou vazio quando dá para salvar.
export function erroDoNome(nome, categorias = [], idAtual = null) {
  const limpo = String(nome || '').trim()

  if (limpo.length < 2) {
    return 'Escreva o nome com pelo menos 2 letras.'
  }

  if (limpo.length > LIMITE_DO_NOME) {
    return `Use no máximo ${LIMITE_DO_NOME} letras.`
  }

  const slug = slugDaCategoria(limpo)

  if (slug.length < 2) {
    return 'Use letras no nome (números e símbolos não contam).'
  }

  const repetida = categorias.find(
    (categoria) =>
      categoria.id !== idAtual &&
      (categoria.slug === slug || tirarAcentos(categoria.nome) === tirarAcentos(limpo)),
  )

  return repetida ? `Já existe a categoria ${repetida.nome}.` : ''
}
