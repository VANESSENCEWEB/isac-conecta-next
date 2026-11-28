'use client'

import { useEffect, useRef, useState } from 'react'
import Alerta from './Alerta.jsx'
import EntreParaPublicar from './EntreParaPublicar.jsx'
import ProcessandoIA from './motion/ProcessandoIA.jsx'
import { useCategoriasLigadas } from '@/hooks/useCategoriasLigadas'
import { acharAutorLembrado, esquecerAutor, lembrarAutor, lerAutorLembrado } from '@/utils/autorLembrado'
import { useConfirmacaoTelefone } from '@/hooks/useConfirmacaoTelefone'
import { useClassificarTexto, useMinhaSuspensao, usePublicarAnuncios } from '@/hooks/usePublicar'
import AvisoConfirmarTelefone from './publicar/AvisoConfirmarTelefone.jsx'
import { LIMITE_DE_CARACTERES } from '@/services/ia'
import { useSessaoStore } from '@/store/useSessaoStore'
import { categoriaLigada } from '@/utils/categoriasLigadas'
import { textoDaSuspensao } from '@/utils/contas'
import {
  filtrarPorAutor,
  listarAutores,
  nomeParaMostrar,
  pareceConversaDoWhatsApp,
  sugerirAutor,
} from '@/utils/conversaWhatsApp'
import { cortarGuardandoOFim, cortarTexto } from '@/utils/cortarTexto'
import { FOTOS_POR_ANUNCIO, otimizarFoto } from '@/utils/otimizarFoto'
import {
  atualizarRascunho,
  descartarRascunho,
  manterSo,
  montarRascunhos,
  precisaEscolher,
  rascunhosProntos,
  whatsappDaConta,
} from '@/utils/rascunhoAnuncio'
import ConfirmacaoPublicar from './publicar/ConfirmacaoPublicar.jsx'
import EntradaPublicar from './publicar/EntradaPublicar.jsx'
import EscolherAnuncios from './publicar/EscolherAnuncios.jsx'
import EnviadoModeracao from './publicar/EnviadoModeracao.jsx'
import PassosPublicar from './publicar/PassosPublicar.jsx'
import RevisaoPublicar from './publicar/RevisaoPublicar.jsx'
import './Botao.css'
import './Conta.css'
import './Publicar.css'

// =============================================================================
// PUBLICAR ANÚNCIO (/publicar)
// Veio do pages/Publicar.jsx do PI, com o mesmo visual (Publicar.css = o do PI).
// Os passos: Entrada (colar ou importar) → Processando (IA) → Revisão → Confirmação → Enviado.
// O que mudou na troca para o Next:
//   • a sessão vinha de um Context (useSessao); agora vem do Zustand (useSessaoStore);
//   • a guarda de rota (RotaProtegida do PI) virou o começo deste componente:
//     visitante vê o convite para entrar (EntreParaPublicar);
//   • chamar a IA e gravar os anúncios eram "await" soltos com vários useState de
//     enviando/erro; agora são dois useMutation (useClassificarTexto e usePublicarAnuncios).
//     Ao gravar, o useMutation invalida a vitrine e o Meus anúncios;
//   • a suspensão, a confirmação do telefone e as categorias ligadas são useQuery;
//   • o CascaPagina (cabeçalho + rodapé) saiu: no Next eles ficam no layout.js.
// =============================================================================

// Frase de quando o arquivo ou o texto passa de 8.000 caracteres.
// Recebe o resultado de cortarTexto.
// Devolve a frase, ou vazio se não cortou.
function avisoDoCorte(resultado) {
  if (!resultado.cortou) {
    return ''
  }

  const total = resultado.total.toLocaleString('pt-BR')

  if (resultado.doFim) {
    return `Suas mensagens tinham ${total} caracteres. Usamos as mais recentes (até 8.000), que são as que costumam estar valendo.`
  }

  return `O texto tinha ${total} caracteres. Usamos só os primeiros 8.000. O resto foi cortado.`
}

// Diz se o arquivo escolhido é um .txt.
// Recebe o arquivo do input.
// Devolve true quando o nome termina em .txt.
function arquivoTxt(arquivo) {
  return String(arquivo?.name || '').toLowerCase().endsWith('.txt')
}

// Uma conversa exportada sem mídia tem poucos KB. 5 MB já é um grupo enorme.
// Acima disso, nem lemos: protege o celular de travar.
const TAMANHO_MAXIMO_DO_ARQUIVO = 5 * 1024 * 1024

// Guarda da página: espera a sessão; visitante vê o convite; quem entrou vê o Publicar.
// Não recebe propriedades.
// Devolve a tela certa para quem está olhando.
export default function Publicar() {
  const conta = useSessaoStore((estado) => estado.conta)
  const carregando = useSessaoStore((estado) => estado.carregando)

  if (carregando) {
    return (
      <main className="aguardando-conta">
        <p>Abrindo sua conta…</p>
      </main>
    )
  }

  if (!conta) {
    return <EntreParaPublicar />
  }

  // A key faz o Publicar começar do zero se outra conta entrar no mesmo aparelho.
  return <TelaPublicar key={conta.id} conta={conta} />
}

// Página /publicar: Entrada, Processando, Revisão e Confirmação.
// Recebe a conta de quem entrou. O bairro da conta completa o card quando a IA não acha.
// Devolve o passo atual.
function TelaPublicar({ conta }) {
  const { id: idDaConta, bairro, nome, telefone, papel } = conta
  // Morador: o WhatsApp de todos os cards é o da conta, travado (D16).
  // Comércio verificado e moderação podem usar outro número (o banco também confere).
  const whatsappTravado = papel === 'morador' ? whatsappDaConta(telefone) : ''
  const exemploAplicado = useRef(false)
  const [passo, setPasso] = useState('entrada')
  const [texto, setTexto] = useState('')
  const [origem, setOrigem] = useState('colado')
  const [nomeArquivo, setNomeArquivo] = useState('')
  // "Qual desses é você?": a conversa inteira fica só na memória do celular.
  const [conversaCompleta, setConversaCompleta] = useState('')
  const [autores, setAutores] = useState([])
  const [autorEscolhido, setAutorEscolhido] = useState('')
  const [avisoCorte, setAvisoCorte] = useState('')
  const [erroEntrada, setErroEntrada] = useState('')
  // A IA (useMutation): enquanto trabalha, data é undefined; no fim, a resposta ou o erro.
  const ia = useClassificarTexto()
  const resultado = ia.data ?? null
  const erroIa = ia.error?.message ?? null
  const [rascunhos, setRascunhos] = useState([])
  const [fonte, setFonte] = useState('')
  // Com muitos anúncios, antes da revisão o app pergunta: "escolher os que quero" ou "um por um".
  // false = ainda perguntando; true = já está na revisão de sempre.
  const [revisaoLiberada, setRevisaoLiberada] = useState(true)
  const [erroRevisao, setErroRevisao] = useState('')
  const [otimizando, setOtimizando] = useState('') // a chave do card que está otimizando fotos
  const [aceitou, setAceitou] = useState(false)
  // Gravar os anúncios (useMutation). O isPending dele é o "Enviando…" do botão.
  const publicacao = usePublicarAnuncios()
  const enviando = publicacao.isPending
  const [erroEnvio, setErroEnvio] = useState('')
  const [enviados, setEnviados] = useState([])
  // Telefone confirmado (D24, opção B): quem ainda não confirmou vê o aviso no lugar do passo 1.
  const telefoneConfirmacao = useConfirmacaoTelefone()
  const precisaConfirmar = !telefoneConfirmacao.carregando && !telefoneConfirmacao.confirmado && !telefoneConfirmacao.erro

  // Conta suspensa (RN10): avisa antes de a pessoa colar o texto. O banco barra de qualquer jeito.
  const suspensao = useMinhaSuspensao()
  // Categorias que a equipe deixou ligadas (Etapa 9c).
  const ligadas = useCategoriasLigadas()

  // Sobe a página a cada passo, para o título não ficar escondido atrás do cabeçalho.
  // A dependência é o passo.
  // Não devolve valor.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [passo])

  // No npm run dev, /publicar?exemplo=1 abre a revisão com a resposta de demonstração.
  // Não chama a IA. Não funciona no build de produção (o Next troca NODE_ENV por "production").
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development' || exemploAplicado.current) {
      return undefined
    }

    if (new URLSearchParams(window.location.search).get('exemplo') !== '1') {
      return undefined
    }

    // O modo estrito do React liga e desliga o efeito uma vez.
    // A marca só fica verdadeira depois que a resposta chega, senão a revisão não abre.
    let viva = true

    import('./motion/demo/respostaDeExemplo.js').then((modulo) => {
      if (!viva) {
        return
      }

      exemploAplicado.current = true
      setRascunhos(montarRascunhos(modulo.RESPOSTA_DE_EXEMPLO.itens, bairro, whatsappTravado))
      setFonte(modulo.RESPOSTA_DE_EXEMPLO.fonte || 'ia')
      setPasso('revisao')
    })

    return () => {
      viva = false
    }
  }, [bairro, whatsappTravado])

  // Guarda o texto digitado. Se não veio de arquivo, a origem é "colado".
  // Recebe o texto novo.
  // Não devolve valor.
  function aoDigitar(valor) {
    const cortado = cortarTexto(valor, LIMITE_DE_CARACTERES)
    setTexto(cortado.texto)
    setAvisoCorte(avisoDoCorte(cortado))
    setErroEntrada('')

    if (!nomeArquivo) {
      setOrigem('colado')
    }
  }

  // Coloca no campo só as mensagens da pessoa escolhida que têm texto.
  // Se passar de 8.000 caracteres, ficam as MAIS RECENTES (os anúncios que ainda valem).
  // Recebe a conversa inteira e o "nome" exato do autor (de listarAutores).
  // Não devolve valor.
  function usarMensagensDe(conversa, nomeDoAutor) {
    const cortado = cortarGuardandoOFim(filtrarPorAutor(conversa, nomeDoAutor), LIMITE_DE_CARACTERES)
    setAutorEscolhido(nomeDoAutor)
    setTexto(cortado.texto)
    setAvisoCorte(avisoDoCorte(cortado))
    // Só fotos: a IA lê texto. Explica em vez de deixar o campo vazio sem motivo.
    setErroEntrada(
      cortado.texto
        ? ''
        : `As mensagens de ${nomeParaMostrar(nomeDoAutor)} nesta conversa são só fotos ou áudios. A IA lê só texto: escreva o anúncio no campo acima.`,
    )
  }

  // Lê o .txt com file.text().
  // Se for uma conversa de grupo, pergunta "Qual desses é você?" antes de mostrar o texto.
  // Se só tiver uma pessoa, já usa as mensagens dela. Se não for do WhatsApp, usa o texto todo.
  // Recebe o arquivo escolhido.
  // Não devolve valor.
  async function aoImportar(arquivo) {
    if (!arquivoTxt(arquivo)) {
      setErroEntrada('Escolha um arquivo .txt exportado do WhatsApp.')
      return
    }

    if (arquivo.size > TAMANHO_MAXIMO_DO_ARQUIVO) {
      setErroEntrada('Esse arquivo é grande demais. Exporte a conversa sem mídia.')
      return
    }

    let lido = ''

    try {
      lido = await arquivo.text()
    } catch {
      setErroEntrada('Não conseguimos ler esse arquivo. Exporte de novo, sem mídia.')
      return
    }

    if (!lido.trim()) {
      setErroEntrada('Esse arquivo está vazio.')
      return
    }

    const quemEscreveu = pareceConversaDoWhatsApp(lido) ? listarAutores(lido) : []

    setNomeArquivo(arquivo.name)
    setOrigem('importado')
    setErroEntrada('')
    setAutores(quemEscreveu)
    setAutorEscolhido('')

    // Não é uma conversa exportada (ou não achamos ninguém): segue como texto colado.
    if (quemEscreveu.length === 0) {
      const cortado = cortarTexto(lido, LIMITE_DE_CARACTERES)
      setConversaCompleta('')
      setTexto(cortado.texto)
      setAvisoCorte(avisoDoCorte(cortado))
      return
    }

    setConversaCompleta(lido)

    // Só uma pessoa escreveu: é ela.
    if (quemEscreveu.length === 1) {
      usarMensagensDe(lido, quemEscreveu[0].nome)
      return
    }

    // Várias pessoas: se ela já escolheu o próprio nome numa importação anterior
    // (guardado só neste aparelho) e esse nome está no arquivo, já usa as mensagens dela.
    // A tela mostra quem foi escolhido, com "Não sou eu · trocar" para corrigir.
    const lembrado = acharAutorLembrado(quemEscreveu, lerAutorLembrado(idDaConta))

    if (lembrado) {
      usarMensagensDe(lido, lembrado)
      return
    }

    // Senão, o campo fica vazio até ela escolher quem é.
    setTexto('')
    setAvisoCorte('')
  }

  // A pessoa tocou no próprio nome em "Qual desses é você?".
  // Recebe o "nome" exato do autor.
  // Não devolve valor.
  function escolherAutor(nomeDoAutor) {
    usarMensagensDe(conversaCompleta, nomeDoAutor)
    // Guarda neste aparelho para a próxima importação já vir escolhida.
    lembrarAutor(idDaConta, nomeDoAutor)
  }

  // Volta para a lista, para escolher outro nome.
  // Não recebe argumentos.
  // Não devolve valor.
  function trocarAutor() {
    // "Não sou eu": o nome guardado estava errado, então esquece.
    esquecerAutor(idDaConta)
    setAutorEscolhido('')
    setTexto('')
    setAvisoCorte('')
  }

  // Esquece o arquivo importado, a conversa e quem foi escolhido.
  // Não recebe argumentos.
  // Não devolve valor.
  function tirarArquivo() {
    setNomeArquivo('')
    setTexto('')
    setOrigem('colado')
    setAvisoCorte('')
    setConversaCompleta('')
    setAutores([])
    setAutorEscolhido('')
  }

  // Manda o texto para a IA e mostra a tela Processando enquanto espera.
  // Não recebe argumentos.
  // Não devolve valor. O resultado chega no estado.
  function analisar() {
    const cortado = cortarTexto(texto, LIMITE_DE_CARACTERES)

    if (cortado.cortou) {
      setTexto(cortado.texto)
      setAvisoCorte(avisoDoCorte(cortado))
      setPasso('entrada')
      return
    }

    if (cortado.texto.trim().length < 5) {
      setErroEntrada('Cole pelo menos uma mensagem.')
      setPasso('entrada')
      return
    }

    setPasso('processando')
    // Limpa a resposta anterior (o "Analisar de novo" começa a animação do zero).
    ia.reset()
    ia.mutate(cortado.texto)
  }

  // Abre a revisão com os cards, já incluindo o que a pessoa marcou como anúncio.
  // Recebe a resposta que a tela Processando entrega no onRevisar.
  // Não devolve valor.
  function abrirRevisao(resposta) {
    // Se a IA escolheu uma categoria desligada, a pessoa escolhe outra na revisão.
    const rascunhosNovos = montarRascunhos(resposta?.itens, bairro, whatsappTravado).map((rascunho) => (
      categoriaLigada(rascunho.categoria, ligadas) ? rascunho : { ...rascunho, categoria: '' }
    ))
    setRascunhos(rascunhosNovos)
    setRevisaoLiberada(!precisaEscolher(rascunhosNovos))
    setFonte(resposta?.fonte || '')
    setErroRevisao('')
    setPasso('revisao')
  }

  // Volta para a entrada sem apagar o texto.
  // Não recebe argumentos.
  // Não devolve valor.
  function voltarEntrada() {
    ia.reset()
    setPasso('entrada')
  }

  // Atualiza um campo de um card.
  // Recebe a chave, o campo e o valor.
  // Não devolve valor.
  function mudarRascunho(chave, campo, valor) {
    setRascunhos((atual) => atualizarRascunho(atual, chave, campo, valor))
    setErroRevisao('')
  }

  // Otimiza as fotos escolhidas (1280 px, WebP) e junta no card. No máximo 4 por card.
  // Recebe a chave do card e os arquivos escolhidos.
  // Não devolve valor. Se alguma foto não servir, mostra o motivo na revisão.
  async function adicionarFotos(chave, arquivos) {
    const card = rascunhos.find((rascunho) => rascunho.chave === chave)
    const cabem = FOTOS_POR_ANUNCIO - (card?.fotos?.length || 0)
    const novas = []
    let problema = ''

    setOtimizando(chave)

    for (const arquivo of arquivos.slice(0, cabem)) {
      const foto = await otimizarFoto(arquivo)

      if (foto.erro) {
        problema = foto.erro
        continue
      }

      // A prévia usa um endereço temporário do próprio navegador (some ao fechar a página).
      novas.push({ ...foto, chave: crypto.randomUUID(), url: URL.createObjectURL(foto.arquivo) })
    }

    setOtimizando('')
    setRascunhos((atual) => atual.map((rascunho) => (
      rascunho.chave === chave ? { ...rascunho, fotos: [...(rascunho.fotos || []), ...novas] } : rascunho
    )))
    setErroRevisao(arquivos.length > cabem ? `Cada anúncio pode ter até ${FOTOS_POR_ANUNCIO} fotos.` : problema)
  }

  // Tira uma foto de um card (e libera a prévia da memória).
  // Recebe a chave do card e a chave da foto.
  // Não devolve valor.
  function removerFotoDoCard(chave, chaveDaFoto) {
    setRascunhos((atual) => atual.map((rascunho) => {
      if (rascunho.chave !== chave) {
        return rascunho
      }

      const foto = rascunho.fotos.find((item) => item.chave === chaveDaFoto)

      if (foto?.url) {
        URL.revokeObjectURL(foto.url)
      }

      return { ...rascunho, fotos: rascunho.fotos.filter((item) => item.chave !== chaveDaFoto) }
    }))
  }

  // "Escolher os que quero": guarda só os marcados e descarta os outros de uma vez.
  // Recebe as chaves marcadas.
  // Não devolve valor.
  function manterEscolhidos(chaves) {
    setRascunhos((atual) => manterSo(atual, chaves))
    setErroRevisao('')
    setRevisaoLiberada(true)
  }

  // Tira um card da lista que vai para a moderação.
  // Recebe a chave do card.
  // Não devolve valor.
  function descartar(chave) {
    setRascunhos((atual) => descartarRascunho(atual, chave))
    setErroRevisao('')
  }

  // Segue para a confirmação só quando todos os cards estão preenchidos.
  // Não recebe argumentos.
  // Não devolve valor.
  function irParaConfirmacao() {
    if (!rascunhosProntos(rascunhos)) {
      setErroRevisao('Corrija os cards com aviso, ou descarte os que não quer enviar.')
      return
    }

    setErroEnvio('')
    setPasso('confirmacao')
  }

  // Grava os anúncios como pendentes, depois que a caixa de responsabilidade foi marcada.
  // Não recebe argumentos.
  // Não devolve valor. Se der certo, mostra "Enviado para a moderação".
  async function confirmar() {
    if (!aceitou) {
      setErroEnvio('Marque que o anúncio é de sua responsabilidade.')
      return
    }

    if (!rascunhosProntos(rascunhos)) {
      setErroRevisao('Corrija os cards com aviso, ou descarte os que não quer enviar.')
      setPasso('revisao')
      return
    }

    setErroEnvio('')

    try {
      const anuncios = await publicacao.mutateAsync({ rascunhos, origem, textoColado: texto })
      setEnviados(anuncios)
      setPasso('enviado')
    } catch (erro) {
      // Se parte já foi, guarda os que chegaram (o erro conta quais).
      setEnviados(erro.anuncios || [])
      setErroEnvio(erro.message)
    }
  }

  // Limpa a página para publicar outra conversa.
  // Não recebe argumentos.
  // Não devolve valor.
  function publicarOutro() {
    setPasso('entrada')
    setTexto('')
    setOrigem('colado')
    setNomeArquivo('')
    setConversaCompleta('')
    setAutores([])
    setAutorEscolhido('')
    setAvisoCorte('')
    setErroEntrada('')
    ia.reset()
    publicacao.reset()
    setRascunhos([])
    setFonte('')
    setErroRevisao('')
    setAceitou(false)
    setErroEnvio('')
    setEnviados([])
  }

  return (
    <main className={`publicar publicar--${passo}`}>
      {suspensao ? (
        <Alerta tipo="erro" titulo={`Sua conta está suspensa ${textoDaSuspensao(suspensao.ate)}`}>
          {suspensao.motivo ? <>Motivo: {suspensao.motivo} </> : null}
          Enquanto isso, você não publica nem edita anúncios, mas pode encerrar os que já tem.
          Se acha que houve um engano, fale com a equipe do ISAC em Perfil → Ajuda e segurança.
        </Alerta>
      ) : null}

      {passo === 'entrada' && !suspensao && precisaConfirmar ? <AvisoConfirmarTelefone /> : null}

      {passo === 'entrada' && !suspensao && !precisaConfirmar && !telefoneConfirmacao.carregando ? (
        <EntradaPublicar
          texto={texto}
          onTexto={aoDigitar}
          avisoCorte={avisoCorte}
          nomeArquivo={nomeArquivo}
          onArquivo={aoImportar}
          onTirarArquivo={tirarArquivo}
          autores={autores}
          autorEscolhido={autorEscolhido}
          autorSugerido={sugerirAutor(autores, { nome, telefone })}
          onEscolherAutor={escolherAutor}
          onTrocarAutor={trocarAutor}
          erro={erroEntrada}
          onAnalisar={analisar}
        />
      ) : null}

      {passo === 'processando' ? (
        <section className="publicar__bloco">
          {/* A seta volta para o passo 1 com o texto guardado (igual ao Cancelar) */}
          <PassosPublicar atual="processando" titulo="Organizando com a IA" onVoltar={voltarEntrada} />
          <ProcessandoIA
            resultado={resultado}
            erro={erroIa}
            onRevisar={abrirRevisao}
            onCancelar={voltarEntrada}
            onTentarDeNovo={analisar}
          />
        </section>
      ) : null}

      {passo === 'revisao' && !revisaoLiberada ? (
        <EscolherAnuncios
          rascunhos={rascunhos}
          onVoltar={voltarEntrada}
          onConferirTodos={() => setRevisaoLiberada(true)}
          onManter={manterEscolhidos}
        />
      ) : null}

      {passo === 'revisao' && revisaoLiberada ? (
        <RevisaoPublicar
          rascunhos={rascunhos}
          fonte={fonte}
          onMudar={mudarRascunho}
          onDescartar={descartar}
          onAdicionarFotos={adicionarFotos}
          onRemoverFoto={removerFotoDoCard}
          otimizando={otimizando}
          erro={erroRevisao}
          onVoltar={voltarEntrada}
          onContinuar={irParaConfirmacao}
        />
      ) : null}

      {passo === 'confirmacao' ? (
        <ConfirmacaoPublicar
          rascunhos={rascunhos}
          aceitou={aceitou}
          onAceitar={setAceitou}
          enviando={enviando}
          erro={erroEnvio}
          onVoltar={() => setPasso('revisao')}
          onConfirmar={confirmar}
        />
      ) : null}

      {passo === 'enviado' ? (
        <EnviadoModeracao anuncios={enviados} onOutro={publicarOutro} />
      ) : null}
    </main>
  )
}
