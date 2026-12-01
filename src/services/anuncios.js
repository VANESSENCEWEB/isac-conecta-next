import { baseDasFotos, obterSupabase, supabaseEstaConfigurado } from '@/lib/supabase'
import { converterAnuncio, limparTextoDaBusca, tirarAcentos } from '@/utils/converterAnuncio'
import { ordenarSemelhantes } from '@/utils/semelhantes'

// =============================================================================
// SERVIÇO DOS ANÚNCIOS
// Só conversa com o Supabase. Quem chama são os hooks de src/hooks/useAnuncios.js
// (TanStack Query). Veio do services/anuncios.js do PI, com uma diferença:
// lá as funções devolviam { anuncios, erro }; aqui elas LANÇAM o erro, porque é
// assim que o useQuery sabe que deu errado e preenche o "error" dele.
// =============================================================================

// As colunas que a vitrine e o detalhe usam. Nada de texto original, alerta da IA
// ou telefone da conta: esses ficam em tabelas que o visitante nem consegue ler.
// "categorias!inner" faz o filtro por categoria valer para a lista inteira.
// "perfis!anuncios_autor_id_fkey" diz qual ligação usar entre anúncio e perfil.
const COLUNAS_DA_VITRINE = `
  id, autor_id, titulo, descricao, preco, tipo_preco, whatsapp, bairro, cidade, detalhes,
  origem, destaque_ate, criado_em,
  categorias!inner ( slug ),
  perfis!anuncios_autor_id_fkey ( nome, verificado, criado_em, foto ),
  anuncio_fotos ( id, caminho, ordem )
`

// Quantos anúncios a vitrine traz de uma vez.
const LIMITE_DA_VITRINE = 50

const ORDENS = {
  recentes: { coluna: 'criado_em', ascending: false },
  'menor-preco': { coluna: 'preco', ascending: true },
  'maior-preco': { coluna: 'preco', ascending: false },
}

// Confere se o texto tem o formato de um id do banco (uuid).
// Recebe o id da rota.
// Devolve true ou false. Assim um link quebrado vira "não encontrado", não erro.
function pareceId(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''))
}

// Para antes de consultar se o .env.local ainda não tem a URL e a chave.
// Não recebe argumentos. Não devolve valor; lança um Error com frase curta.
function exigirBanco() {
  if (!supabaseEstaConfigurado()) {
    throw new Error('O app ainda não está ligado ao banco.')
  }
}

// Converte as linhas do banco no formato que as telas usam.
// Recebe a lista do Supabase. Devolve a lista de anúncios.
function converterLista(linhas) {
  const agora = new Date()
  const base = baseDasFotos()
  return (linhas || []).map((linha) => converterAnuncio(linha, agora, base))
}

// Lista os anúncios ativos da vitrine, na ordem escolhida.
// Recebe { busca, categoria, ordem }: o texto digitado, o slug da categoria (ou "todos") e a ordem.
// Devolve a lista de anúncios. O RLS deixa a pessoa logada ver os próprios pendentes,
// por isso a consulta sempre pede status = 'ativo'.
// Lança um Error se o banco não responder.
export async function listarAnuncios({ busca = '', categoria = 'todos', ordem = 'recentes' } = {}) {
  exigirBanco()
  const { coluna, ascending } = ORDENS[ordem] || ORDENS.recentes

  let consulta = obterSupabase().from('anuncios').select(COLUNAS_DA_VITRINE).eq('status', 'ativo')

  if (categoria && categoria !== 'todos') {
    consulta = consulta.eq('categorias.slug', categoria)
  }

  const texto = limparTextoDaBusca(busca)

  if (texto) {
    // busca_texto = título + descrição sem acento (migration 019 do PI):
    // "fogao" acha "Fogão".
    consulta = consulta.ilike('busca_texto', `%${tirarAcentos(texto)}%`)
  }

  const { data, error } = await consulta
    .order(coluna, { ascending, nullsFirst: false })
    .limit(LIMITE_DA_VITRINE)

  if (error) {
    throw new Error('Não foi possível carregar os anúncios. Tente de novo.')
  }

  return converterLista(data)
}

// DESTAQUES (a terceira entidade do projeto): os anúncios com destaque_ate no futuro.
// Veio do buscarDestaques do PI. O destaque é dado pela equipe do ISAC (no PI, tela
// Selos e destaques); aqui o site só exibe. Só entram os que têm foto (o card é a foto).
// Não recebe argumentos.
// Devolve a lista, do destaque que vence por último para o que vence primeiro.
// Lança um Error se o banco não responder.
export async function listarDestaques() {
  exigirBanco()

  const { data, error } = await obterSupabase()
    .from('anuncios')
    .select(COLUNAS_DA_VITRINE)
    .eq('status', 'ativo')
    .gt('destaque_ate', new Date().toISOString())
    .order('destaque_ate', { ascending: false })
    .limit(20)

  if (error) {
    throw new Error('Não foi possível carregar os destaques. Tente de novo.')
  }

  // O card só sabe "tem destaque: sim/não"; a página mostra também até quando vale.
  const linhas = data || []
  return converterLista(linhas)
    .map((anuncio, posicao) => ({ ...anuncio, destaqueAte: linhas[posicao].destaque_ate }))
    .filter((anuncio) => anuncio.fotos.length > 0)
}

// Busca um anúncio pelo id, para a tela de detalhe.
// Recebe o id da rota (/anuncio/<id>).
// Devolve o anúncio, ou null se ele não existir (ou não estiver visível para quem vê).
// Lança um Error se o banco não responder.
export async function buscarAnuncio(id) {
  if (!pareceId(id)) {
    return null
  }

  exigirBanco()

  const { data, error } = await obterSupabase()
    .from('anuncios')
    .select(COLUNAS_DA_VITRINE)
    .eq('id', id)
    .maybeSingle()

  if (error) {
    throw new Error('Não foi possível carregar o anúncio. Tente de novo.')
  }

  return data ? converterAnuncio(data, new Date(), baseDasFotos()) : null
}

// "Você também pode gostar" no fim do detalhe: mesma categoria, mesmo bairro primeiro.
// Recebe o anúncio aberto e quantos trazer (4).
// Devolve a lista (pode ser vazia). Lança um Error se o banco não responder.
export async function listarSemelhantes(anuncio, limite = 4) {
  if (!anuncio || !pareceId(anuncio.id)) {
    return []
  }

  exigirBanco()

  // Pede mais que o limite para sobrar material depois de pôr o mesmo bairro na frente.
  const { data, error } = await obterSupabase()
    .from('anuncios')
    .select(COLUNAS_DA_VITRINE)
    .eq('status', 'ativo')
    .eq('categorias.slug', anuncio.categoria)
    .neq('id', anuncio.id)
    .order('criado_em', { ascending: false })
    .limit(limite * 4)

  if (error) {
    throw new Error('Não foi possível carregar anúncios parecidos.')
  }

  return ordenarSemelhantes(converterLista(data), anuncio.bairro).slice(0, limite)
}

// Pergunta se a equipe já confirmou o WhatsApp de quem anunciou (migration 021 do PI).
// Recebe o id de quem anunciou.
// Devolve true, false, ou null quando não dá para saber (aí o selo só não aparece).
// Não lança erro: o selo é um extra, a página funciona sem ele.
export async function buscarWhatsappConfirmado(autorId) {
  if (!autorId || !supabaseEstaConfigurado()) {
    return null
  }

  const { data, error } = await obterSupabase()
    .from('perfis')
    .select('whatsapp_confirmado')
    .eq('id', autorId)
    .maybeSingle()

  if (error || !data) {
    return null
  }

  return data.whatsapp_confirmado === true
}

// MEUS FAVORITOS (/favoritos): busca os anúncios que a pessoa marcou com o coração.
// Recebe a lista de ids salvos (vem do useFavoritos).
// Devolve a lista de anúncios ativos desses ids. Anúncio encerrado ou apagado não volta.
// Lança um Error se o banco não responder.
export async function listarAnunciosPorIds(ids) {
  exigirBanco()

  if (!ids.length) {
    return []
  }

  const { data, error } = await obterSupabase()
    .from('anuncios')
    .select(COLUNAS_DA_VITRINE)
    .in('id', ids)
    .eq('status', 'ativo')

  if (error) {
    throw new Error('Não foi possível carregar os favoritos. Tente de novo.')
  }

  return converterLista(data)
}
