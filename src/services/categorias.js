import { obterSupabase, supabaseEstaConfigurado } from '@/lib/supabase'

// =============================================================================
// SERVIÇO DAS CATEGORIAS: o CRUD da segunda entidade do projeto
//   • Read:   listarCategorias (todos; a equipe vê também as desligadas)
//   • Create: criarCategoria
//   • Update: renomearCategoria, ligarCategoria e moverCategoria
//   • Delete: apagarCategoria
// Quem pode criar, mudar e apagar é só a equipe do ISAC: o banco confere (RLS e as
// funções ligar_categoria e mover_categoria da migration 011 do PI).
// Só conversa com o Supabase. Quem chama são os hooks de src/hooks/useCategorias.js.
// Diferença para o PI: lá a função devolvia { categorias, erro }; aqui ela LANÇA o erro,
// porque é assim que o useQuery sabe que deu errado e preenche o "error" dele.
// =============================================================================

// Lista as categorias na ordem da vitrine.
// Não recebe argumentos.
// Devolve [{ id, slug, nome, ordem, ativa }]. Para quem não é da equipe, o banco já
// devolve só as ligadas (regra de segurança RLS do PI).
// Lança um Error com uma frase curta se o banco não estiver ligado ou não responder.
export async function listarCategorias() {
  if (!supabaseEstaConfigurado()) {
    throw new Error('O app ainda não está ligado ao banco.')
  }

  const { data, error } = await obterSupabase()
    .from('categorias')
    .select('id, slug, nome, ordem, ativa')
    .order('ordem')
    .order('id')

  if (error) {
    throw new Error('Não foi possível carregar as categorias. Tente de novo.')
  }

  return data || []
}

// Os slugs das categorias ligadas, na ordem da vitrine (veio do PI).
// Não recebe argumentos.
// Devolve a lista de slugs, ou null se não deu para ler (aí a tela mostra todas).
// Não lança erro: no Publicar, sem essa lista, a revisão só não esconde as desligadas
// (o banco recusa uma categoria desligada de qualquer jeito).
export async function slugsDasCategoriasLigadas() {
  try {
    const categorias = await listarCategorias()
    return categorias.length ? categorias.filter((categoria) => categoria.ativa).map((categoria) => categoria.slug) : null
  } catch {
    return null
  }
}

// Traduz o erro do banco numa frase curta para a tela.
// Recebe o erro do Supabase. Devolve a frase (nunca o SQL).
function mensagemDoErro(erro) {
  const texto = String(erro?.message || '')
  const codigo = String(erro?.code || '')

  // Frases que o próprio banco já escreve em português (migration 011).
  if (['Só a equipe', 'pelo menos uma', 'não encontrada'].some((trecho) => texto.includes(trecho))) {
    return texto
  }

  if (codigo === '23505') {
    return 'Já existe uma categoria com esse nome.'
  }

  // A categoria ainda tem anúncios ligados a ela (a chave estrangeira não deixa apagar).
  if (codigo === '23503') {
    return 'Esta categoria tem anúncios. Desligue a categoria em vez de apagar: os anúncios ficam guardados.'
  }

  if (codigo === '23514') {
    return 'Confira o nome: de 2 a 30 letras.'
  }

  if (codigo === '42501' || /row-level security|permission denied/i.test(texto)) {
    return 'Só a equipe do ISAC pode mudar as categorias.'
  }

  if (/failed to fetch|network|load failed/i.test(texto)) {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  return 'Não foi possível salvar agora. Tente de novo.'
}

// Para antes de gravar se o .env.local ainda não tem a URL e a chave.
function exigirBanco() {
  if (!supabaseEstaConfigurado()) {
    throw new Error('O app ainda não está ligado ao banco.')
  }
}

// CREATE: cria uma categoria nova, ligada, no fim da vitrine.
// Recebe { nome, slug } (o slug vem de slugDaCategoria). Devolve a categoria criada; lança o erro.
export async function criarCategoria({ nome, slug }) {
  exigirBanco()
  const supabase = obterSupabase()

  // A nova entra depois da última (a ordem é a da vitrine).
  const { data: ultima } = await supabase
    .from('categorias')
    .select('ordem')
    .order('ordem', { ascending: false })
    .limit(1)
    .maybeSingle()

  const { data, error } = await supabase
    .from('categorias')
    .insert({ nome: nome.trim(), slug, ordem: (ultima?.ordem ?? 0) + 1, ativa: true })
    .select('id, slug, nome, ordem, ativa')
    .single()

  if (error) {
    throw new Error(mensagemDoErro(error))
  }

  return data
}

// UPDATE: troca o nome da categoria. O slug não muda, para os links e anúncios não quebrarem.
// Recebe { id, nome }. Lança o erro.
export async function renomearCategoria({ id, nome }) {
  exigirBanco()
  const { data, error } = await obterSupabase()
    .from('categorias')
    .update({ nome: nome.trim() })
    .eq('id', id)
    .select('id')

  if (error) {
    throw new Error(mensagemDoErro(error))
  }

  // O RLS não dá erro para quem não é da equipe: só não muda nenhuma linha.
  if (!data?.length) {
    throw new Error('Só a equipe do ISAC pode mudar as categorias.')
  }
}

// UPDATE: liga ou desliga (função ligar_categoria do banco: nunca deixa a vitrine sem nenhuma).
// Recebe { id, ativa }. Lança o erro.
export async function ligarCategoria({ id, ativa }) {
  exigirBanco()
  const { error } = await obterSupabase().rpc('ligar_categoria', { p_categoria_id: id, p_ativa: ativa })

  if (error) {
    throw new Error(mensagemDoErro(error))
  }
}

// UPDATE: sobe (-1) ou desce (1) a categoria uma posição (função mover_categoria do banco).
// Recebe { id, direcao }. Lança o erro.
export async function moverCategoria({ id, direcao }) {
  exigirBanco()
  const { error } = await obterSupabase().rpc('mover_categoria', { p_categoria_id: id, p_direcao: direcao })

  if (error) {
    throw new Error(mensagemDoErro(error))
  }
}

// DELETE: apaga a categoria. O banco não deixa se ela ainda tiver anúncios.
// Recebe o id. Lança o erro.
export async function apagarCategoria(id) {
  exigirBanco()
  const { data, error } = await obterSupabase().from('categorias').delete().eq('id', id).select('id')

  if (error) {
    throw new Error(mensagemDoErro(error))
  }

  if (!data?.length) {
    throw new Error('Só a equipe do ISAC pode apagar categorias.')
  }
}
