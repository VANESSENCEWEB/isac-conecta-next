'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Alerta from './Alerta.jsx'
import Botao from './Botao.jsx'
import { IconeVoltar } from './Icones.jsx'
import SeloStatus from './SeloStatus.jsx'
import SoComConta from './SoComConta.jsx'
import { buscarCategoria } from '@/dados/categorias'
import { CONTATO_ISAC } from '@/dados/contatoIsac'
import { useEncerrarAnuncio, useExcluirAnuncio, useMeuAnuncio } from '@/hooks/useMeusAnuncios'
import { formatarPreco } from '@/utils/formatarPreco'
import { linksDeRevisao } from '@/utils/contatoIsac'
import { acoesDoStatus, explicacaoDoStatus } from '@/utils/meusAnuncios'
import './Botao.css'
import './MeusAnuncios.css'

// =============================================================================
// UM ANÚNCIO MEU (/meus-anuncios/<id>): status, retorno da moderação e as ações.
// Veio do pages/morador/MeuAnuncio.jsx do PI, com o mesmo visual.
// Na troca para o Next:
//   • buscar era useEffect + useState + um contador "recarregar"; agora é useMeuAnuncio
//     (useQuery), que abre na hora quando a pessoa vem da lista;
//   • Encerrar e Excluir viraram useMutation (o "U" e o "D" do CRUD). Ao terminar,
//     eles invalidam Meus anúncios e a vitrine, então nada precisa recarregar à mão;
//   • o id vinha do useParams; agora chega da página (app/meus-anuncios/[id]/page.jsx).
// =============================================================================

// Textos da confirmação de cada ação perigosa.
const CONFIRMACOES = {
  encerrar: {
    titulo: 'Encerrar este anúncio?',
    texto: 'Ele sai da vitrine e não volta. Use quando já vendeu ou não oferece mais.',
    botao: 'Sim, encerrar',
  },
  excluir: {
    titulo: 'Excluir de vez?',
    texto: 'O anúncio e o histórico dele são apagados e não dá para desfazer.',
    botao: 'Sim, excluir',
  },
}

// O retorno da equipe do ISAC (RF18): motivo e mensagem.
// Recebe o anúncio.
// Devolve o quadro amarelo (ajuste) ou vermelho (recusado), ou nada.
function RetornoDaModeracao({ anuncio }) {
  if (!['ajuste', 'recusado'].includes(anuncio.status) || !anuncio.motivo) {
    return null
  }

  return (
    <section className={`meu__retorno meu__retorno--${anuncio.status}`} aria-labelledby="titulo-retorno">
      <h2 id="titulo-retorno">{anuncio.status === 'ajuste' ? 'A equipe pediu um ajuste' : 'Por que foi recusado'}</h2>
      <p><strong>Motivo:</strong> {anuncio.motivo}</p>
      {anuncio.mensagem ? <blockquote>{anuncio.mensagem}</blockquote> : null}
      <p className="meu__assinatura">Equipe ISAC</p>
      <PedirRevisao anuncio={anuncio} />
    </section>
  )
}

// "Acha que foi um engano?": a pessoa fala com a equipe do ISAC, já com o anúncio na mensagem.
// Recebe o anúncio.
// Devolve os botões de WhatsApp e e-mail, ou um aviso se o ISAC ainda não informou o contato.
function PedirRevisao({ anuncio }) {
  const links = linksDeRevisao(anuncio, CONTATO_ISAC)
  const temContato = Boolean(links.whatsapp || links.email)

  return (
    <div className="meu__revisao">
      <p><strong>Acha que foi um engano?</strong> Fale com a equipe do ISAC. A mensagem já vai com o nome e o código do anúncio.</p>
      {temContato ? (
        <div className="meu__revisao-links">
          {links.whatsapp ? (
            <a className="botao botao--secundario" href={links.whatsapp} target="_blank" rel="noopener noreferrer">
              Falar pelo WhatsApp
            </a>
          ) : null}
          {links.email ? (
            <a className="botao botao--secundario" href={links.email}>Mandar e-mail</a>
          ) : null}
        </div>
      ) : (
        <p className="meu__assinatura">O contato do ISAC ainda vai ser informado aqui.</p>
      )}
    </div>
  )
}

// Página: só para quem entrou.
// Recebe o id do anúncio (da rota).
export default function MeuAnuncio({ id }) {
  return (
    <SoComConta>
      <TelaMeuAnuncio id={id} />
    </SoComConta>
  )
}

// Detalhe de um anúncio da pessoa: status, retorno da moderação e as ações.
// Recebe o id.
// Devolve a página.
function TelaMeuAnuncio({ id }) {
  const router = useRouter()
  const consulta = useMeuAnuncio(id)
  const encerrar = useEncerrarAnuncio()
  const excluir = useExcluirAnuncio()
  const [confirmando, setConfirmando] = useState('')
  const confirmacaoRef = useRef(null)
  // Os mesmos nomes do PI, para o resto da tela continuar igual.
  const carga = { anuncio: consulta.data ?? null, erro: consulta.error?.message || '' }
  const acao = confirmando === 'excluir' ? excluir : encerrar
  const agindo = acao.isPending
  const erroAcao = acao.error?.message || ''

  // Leva o foco para a pergunta de confirmação quando ela aparece.
  useEffect(() => {
    if (confirmando) {
      confirmacaoRef.current?.focus()
    }
  }, [confirmando])

  const carregando = consulta.isPending
  const anuncio = carregando ? null : carga.anuncio

  // Abre ou fecha a pergunta "Encerrar?/Excluir?" e esquece o erro da tentativa anterior.
  // Recebe "encerrar", "excluir" ou "" (fechar). Não devolve valor.
  function pedirConfirmacao(qual) {
    encerrar.reset()
    excluir.reset()
    setConfirmando(qual)
  }

  // Encerra ou exclui, depois da confirmação.
  // Não recebe argumentos (a ação está em "confirmando").
  // Não devolve valor. Excluiu: volta para a lista. Encerrou: o useQuery traz o status novo.
  function confirmar() {
    if (confirmando === 'excluir') {
      excluir.mutate(id, { onSuccess: () => router.push('/meus-anuncios') })
      return
    }

    encerrar.mutate(id, { onSuccess: () => setConfirmando('') })
  }

  return (
    <main className="meus meu">
      <Link className="meu__voltar" href="/meus-anuncios">
        <IconeVoltar />
        Meus anúncios
      </Link>

      {carregando ? <p aria-busy="true">Carregando…</p> : null}

      {!carregando && carga.erro ? (
        <Alerta tipo="erro" titulo="Não foi possível carregar">
          {carga.erro}
        </Alerta>
      ) : null}

      {!carregando && !carga.erro && !anuncio ? (
        <div className="meus__vazio">
          <h2>Anúncio não encontrado</h2>
          <p>Ele pode ter sido excluído, ou o link não é de um anúncio seu.</p>
        </div>
      ) : null}

      {anuncio ? <ConteudoMeuAnuncio anuncio={anuncio} onPedir={pedirConfirmacao} confirmando={confirmando} /> : null}

      {anuncio && confirmando ? (
        <section className={`meu__confirmacao meu__confirmacao--${confirmando}`} aria-labelledby="titulo-confirmacao">
          <h2 id="titulo-confirmacao" tabIndex={-1} ref={confirmacaoRef}>{CONFIRMACOES[confirmando].titulo}</h2>
          <p>{CONFIRMACOES[confirmando].texto}</p>
          {erroAcao ? (
            <Alerta tipo="erro" titulo="Não deu certo">
              {erroAcao}
            </Alerta>
          ) : null}
          <div className="meu__acoes">
            <Botao tipo="cancelar" onClick={() => pedirConfirmacao('')} desabilitado={agindo}>Cancelar</Botao>
            {/* Encerrar é terracota; Excluir é vermelho, porque apaga de vez. */}
            <Botao tipo={confirmando === 'excluir' ? 'perigo' : 'destaque'} onClick={confirmar} desabilitado={agindo}>
              {agindo ? 'Aguarde…' : CONFIRMACOES[confirmando].botao}
            </Botao>
          </div>
        </section>
      ) : null}
    </main>
  )
}

// O miolo: status, explicação, retorno, resumo do anúncio e os botões.
// Recebe o anúncio, a função que pede a confirmação e qual confirmação está aberta.
// Devolve o conteúdo.
function ConteudoMeuAnuncio({ anuncio, onPedir, confirmando }) {
  const categoria = buscarCategoria(anuncio.categoria)
  const preco = formatarPreco(anuncio)
  const acoes = acoesDoStatus(anuncio.status)

  return (
    <>
      <header className="meu__cabeca">
        <SeloStatus status={anuncio.status} />
        <h1>{anuncio.titulo}</h1>
        <p>{explicacaoDoStatus(anuncio.status)}</p>
      </header>

      <RetornoDaModeracao anuncio={anuncio} />

      <section className="meu__resumo" aria-label="Como está o anúncio">
        {anuncio.fotos[0] ? <img src={anuncio.fotos[0]} alt="" /> : null}
        <dl>
          <div><dt>Categoria</dt><dd>{categoria.nome}</dd></div>
          <div><dt>Preço</dt><dd>{preco.principal}{preco.sufixo}</dd></div>
          <div><dt>Bairro</dt><dd>{anuncio.bairro}</dd></div>
        </dl>
        {anuncio.descricao ? <p>{anuncio.descricao}</p> : null}
      </section>

      {confirmando ? null : (
        <div className="meu__acoes">
          {acoes.editar ? (
            <Link className="botao botao--primario" href={`/anuncio/${anuncio.id}/editar`}>
              {anuncio.status === 'ajuste' ? 'Editar e reenviar' : 'Editar'}
            </Link>
          ) : null}
          {anuncio.status === 'ativo' ? (
            <Link className="botao botao--secundario" href={`/anuncio/${anuncio.id}`}>Ver na vitrine</Link>
          ) : null}
          {acoes.publicarDeNovo ? (
            <Link className="botao botao--primario" href="/publicar">Publicar de novo</Link>
          ) : null}
          {acoes.encerrar ? (
            <Botao tipo="perigo-contorno" onClick={() => onPedir('encerrar')}>Encerrar</Botao>
          ) : null}
          <Botao tipo="perigo-contorno" onClick={() => onPedir('excluir')}>Excluir</Botao>
        </div>
      )}
    </>
  )
}
