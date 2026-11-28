import { baseDasFotos, obterSupabase, supabaseEstaConfigurado } from '@/lib/supabase'
import { converterAnuncio } from '@/utils/converterAnuncio'
import { mudancasDaEdicao } from '@/utils/meusAnuncios'
import { enviarFotos, posicoesLivres, removerFoto } from '@/services/fotos'

// =============================================================================
// SERVIÇO DE MEUS ANÚNCIOS (o CRUD de quem anunciou)
// A pessoa vê, edita, encerra e exclui SÓ os anúncios dela.
// Quem garante isso é o banco (RLS): mesmo pedindo o id de outra pessoa, nada volta.
// O gatilho aplicar_regras_do_anuncio põe o anúncio editado de volta em "pendente".
// Veio do services/meusAnuncios.js do PI. Diferença: lá cada função devolvia { erro };
// aqui ela LANÇA o erro, que é como o useQuery e o useMutation sabem que deu errado
// (os hooks ficam em src/hooks/useMeusAnuncios.js).
// =============================================================================

const COLUNAS = `
  id, titulo, descricao, preco, tipo_preco, whatsapp, bairro, cidade, detalhes,
  origem, destaque_ate, criado_em, atualizado_em, status, motivo_moderacao, mensagem_moderacao,
  categorias ( slug ),
  anuncio_fotos ( id, caminho, ordem )
`

// Traduz o erro do banco numa frase curta para a tela.
// Recebe o erro. Devolve a frase.
function mensagemDoErro(erro) {
  const texto = String(erro?.message || '').toLowerCase()

  if (texto.includes('não pode mais ser editado')) {
    return 'Este anúncio não pode mais ser editado. Publique um novo.'
  }

  if (texto.includes('suspensa')) {
    return 'Sua conta está suspensa e não pode editar agora.'
  }

  if (/failed to fetch|network|load failed/.test(texto)) {
    return 'Sem conexão. Verifique a internet e tente de novo.'
  }

  return 'Não foi possível concluir agora. Tente de novo.'
}

// Pega o id de quem está logado.
// Recebe o cliente. Devolve o id; lança um Error se ninguém entrou.
async function idDaPessoa(supabase) {
  const { data } = await supabase.auth.getUser()
  const id = data?.user?.id

  if (!id) {
    throw new Error('Entre na sua conta para ver seus anúncios.')
  }

  return id
}

// Para antes de consultar se o .env.local ainda não tem a URL e a chave.
function exigirBanco() {
  if (!supabaseEstaConfigurado()) {
    throw new Error('O app ainda não está ligado ao banco.')
  }
}

// Converte a linha do banco no anúncio das telas, com os campos da moderação.
// Recebe a linha. Devolve o anúncio com status, motivo, mensagem e as datas.
function montarMeuAnuncio(linha) {
  return {
    ...converterAnuncio(linha, new Date(), baseDasFotos()),
    status: linha.status,
    motivo: linha.motivo_moderacao || '',
    mensagem: linha.mensagem_moderacao || '',
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
  }
}

// READ (lista): todos os anúncios da pessoa logada, de todos os status.
// Não recebe argumentos. Devolve a lista; lança o erro.
export async function listarMeusAnuncios() {
  exigirBanco()
  const supabase = obterSupabase()
  const pessoaId = await idDaPessoa(supabase)

  const { data, error } = await supabase
    .from('anuncios')
    .select(COLUNAS)
    .eq('autor_id', pessoaId)
    .order('atualizado_em', { ascending: false })
    .limit(200)

  if (error) {
    throw new Error(mensagemDoErro(error))
  }

  return (data || []).map(montarMeuAnuncio)
}

// READ (um): um anúncio da pessoa logada.
// Recebe o id. Devolve o anúncio, ou null se não existir ou não for dela; lança o erro.
export async function buscarMeuAnuncio(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ''))) {
    return null
  }

  exigirBanco()
  const supabase = obterSupabase()
  const pessoaId = await idDaPessoa(supabase)

  const { data, error } = await supabase
    .from('anuncios')
    .select(COLUNAS)
    .eq('id', id)
    .eq('autor_id', pessoaId)
    .maybeSingle()

  if (error) {
    throw new Error(mensagemDoErro(error))
  }

  return data ? montarMeuAnuncio(data) : null
}

// Busca o id numérico de uma categoria (o banco guarda o número).
// Recebe o cliente e o slug ("produtos"). Devolve o id, ou null.
async function idDaCategoria(supabase, slug) {
  const { data } = await supabase.from('categorias').select('id').eq('slug', slug).maybeSingle()
  return data?.id ?? null
}

// Aplica as mudanças das fotos: tira as removidas e sobe as novas nas posições livres.
// Recebe o id, as fotos que o anúncio tinha, as que ficam e as novas (já otimizadas).
// Lança o erro, se uma foto falhar.
async function salvarFotos(id, fotosAntes, fotosQueFicam, fotosNovas) {
  const removidas = fotosAntes.filter((foto) => !fotosQueFicam.some((fica) => fica.id === foto.id))

  for (const foto of removidas) {
    const resultado = await removerFoto(foto)

    if (resultado.erro) {
      throw new Error(resultado.erro)
    }
  }

  if (fotosNovas.length) {
    const envio = await enviarFotos(id, fotosNovas, posicoesLivres(fotosQueFicam))

    if (envio.erro) {
      throw new Error(envio.erro)
    }
  }
}

// UPDATE: salva a edição e as fotos. O banco põe o anúncio de volta em "pendente".
// O WhatsApp e os campos da moderação não vão (veja mudancasDaEdicao).
// Recebe { id, formulario, fotosAntes, fotosQueFicam, fotosNovas }.
// Não devolve valor; lança o erro.
export async function salvarEdicao({ id, formulario, fotosAntes = [], fotosQueFicam = [], fotosNovas = [] }) {
  exigirBanco()
  const supabase = obterSupabase()
  const categoriaId = await idDaCategoria(supabase, formulario.categoria)

  if (!categoriaId) {
    throw new Error('Não achamos essa categoria. Escolha outra.')
  }

  const { data, error } = await supabase
    .from('anuncios')
    .update(mudancasDaEdicao(formulario, categoriaId))
    .eq('id', id)
    .select('id')

  if (error) {
    throw new Error(mensagemDoErro(error))
  }

  if (!data?.length) {
    throw new Error('Não foi possível salvar. O anúncio pode não ser mais seu.')
  }

  await salvarFotos(id, fotosAntes, fotosQueFicam, fotosNovas)
}

// UPDATE (status): encerra o anúncio. Ele sai da vitrine e não volta.
// Recebe o id. Lança o erro.
export async function encerrarAnuncio(id) {
  exigirBanco()
  const { data, error } = await obterSupabase()
    .from('anuncios')
    .update({ status: 'encerrado' })
    .eq('id', id)
    .select('id')

  if (error || !data?.length) {
    throw new Error(error ? mensagemDoErro(error) : 'Não foi possível encerrar.')
  }
}

// DELETE: exclui o anúncio de vez (com o texto original, as fotos e o histórico, em cascata).
// Recebe o id. Lança o erro.
export async function excluirAnuncio(id) {
  exigirBanco()
  const { data, error } = await obterSupabase().from('anuncios').delete().eq('id', id).select('id')

  if (error || !data?.length) {
    throw new Error(error ? mensagemDoErro(error) : 'Não foi possível excluir.')
  }
}
