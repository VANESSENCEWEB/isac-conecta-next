'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Alerta from './Alerta.jsx'
import Botao from './Botao.jsx'
import SeletorFotos from './SeletorFotos.jsx'
import SoComConta from './SoComConta.jsx'
import { IconeVoltar } from './Icones.jsx'
import { useCategoriasLigadas } from '@/hooks/useCategoriasLigadas'
import { useMeuAnuncio, useSalvarEdicao } from '@/hooks/useMeusAnuncios'
import { filtrarLigadas } from '@/utils/categoriasLigadas'
import { acoesDoStatus, errosDaEdicao, formularioDoAnuncio } from '@/utils/meusAnuncios'
import { FOTOS_POR_ANUNCIO, otimizarFoto } from '@/utils/otimizarFoto'
import { CATEGORIAS_DO_ANUNCIO, mascararWhatsapp, precisaDeFoto } from '@/utils/rascunhoAnuncio'
import './Botao.css'
import './MeusAnuncios.css'

// =============================================================================
// EDITAR ANÚNCIO (/anuncio/<id>/editar): o "U" do CRUD
// Veio do pages/morador/EditarAnuncio.jsx do PI, com o mesmo visual.
// Na troca para o Next:
//   • buscar o anúncio era useEffect + useState; agora é useMeuAnuncio (useQuery).
//     O formulário só aparece quando o anúncio chega, então já nasce preenchido
//     (no PI o useEffect preenchia depois);
//   • salvar era um await com useState de "salvando"; agora é useSalvarEdicao
//     (useMutation). Ele grava o texto e as fotos e invalida Meus anúncios e a vitrine;
//   • navigate → router.push; Link to → href; o id chega da página.
// No PI o endereço era /meus-anuncios/:id/editar; aqui ficou /anuncio/[id]/editar,
// a rota que já estava no plano do projeto.
// =============================================================================

// Acha a mensagem de erro de um campo.
// Recebe a lista de erros e o nome do campo.
// Devolve a frase, ou vazio.
function erroDoCampo(erros, campo) {
  return erros.find((erro) => erro.campo === campo)?.mensagem || ''
}

// Página: só para quem entrou.
// Recebe o id do anúncio (da rota).
export default function EditarAnuncio({ id }) {
  return (
    <SoComConta>
      <TelaEditar id={id} />
    </SoComConta>
  )
}

// Busca o anúncio e decide: carregando, não pode editar, ou o formulário.
// Recebe o id. Devolve a página.
function TelaEditar({ id }) {
  const { data: anuncio, isPending, error } = useMeuAnuncio(id)

  if (isPending) {
    return (
      <main className="meus"><p aria-busy="true">Carregando…</p></main>
    )
  }

  if (error) {
    return (
      <main className="meus">
        <Alerta tipo="erro" titulo="Não foi possível carregar">
          {error.message}
        </Alerta>
      </main>
    )
  }

  if (!anuncio || !acoesDoStatus(anuncio.status).editar) {
    return (
      <main className="meus">
        <div className="meus__vazio">
          <h2>Este anúncio não pode ser editado</h2>
          <p>Anúncios recusados ou encerrados não voltam. Publique um novo.</p>
          <Link href="/meus-anuncios">Voltar para Meus anúncios</Link>
        </div>
      </main>
    )
  }

  // A key faz o formulário começar de novo se o anúncio mudar no banco (outra versão).
  return <FormularioEdicao key={`${anuncio.id}-${anuncio.atualizadoEm}`} anuncio={anuncio} />
}

// Editar um anúncio (Etapa 8). Ao salvar, ele volta para "pendente" e a equipe confere de novo.
// O WhatsApp não aparece para editar: é sempre o da conta (D16).
// Recebe o anúncio já carregado (o formulário nasce com os dados dele).
// Devolve a página.
function FormularioEdicao({ anuncio }) {
  const id = anuncio.id
  const router = useRouter()
  const salvar = useSalvarEdicao()
  const [formulario, setFormulario] = useState(() => formularioDoAnuncio(anuncio))
  // Categorias ligadas (a do anúncio continua na lista mesmo se a equipe desligou).
  const ligadas = useCategoriasLigadas()
  const [tentou, setTentou] = useState(false)
  const salvando = salvar.isPending
  const erroServidor = salvar.error?.message || ''
  // Fotos: as que já estão no anúncio (podem sair) e as novas (ainda no aparelho).
  const [fotosQueFicam, setFotosQueFicam] = useState(() => anuncio.listaDeFotos || [])
  const [fotosNovas, setFotosNovas] = useState([])
  const [otimizando, setOtimizando] = useState(false)
  const [erroFoto, setErroFoto] = useState('')

  const totalDeFotos = fotosQueFicam.length + fotosNovas.length
  const faltaFoto = Boolean(formulario) && precisaDeFoto(formulario.categoria) && totalDeFotos === 0
  const erros = formulario && tentou ? errosDaEdicao(formulario) : []

  // As fotos na ordem em que aparecem: primeiro as que já estavam, depois as novas.
  const fotosNaTela = [
    ...fotosQueFicam.map((foto) => ({ chave: `salva-${foto.id}`, url: foto.url })),
    ...fotosNovas,
  ]

  // Otimiza as fotos escolhidas e guarda para enviar ao salvar.
  // Recebe os arquivos escolhidos.
  // Não devolve valor.
  async function adicionarFotos(arquivos) {
    const cabem = FOTOS_POR_ANUNCIO - totalDeFotos
    const novas = []
    let problema = arquivos.length > cabem ? `O anúncio pode ter até ${FOTOS_POR_ANUNCIO} fotos.` : ''

    setOtimizando(true)

    for (const arquivo of arquivos.slice(0, cabem)) {
      const foto = await otimizarFoto(arquivo)

      if (foto.erro) {
        problema = foto.erro
        continue
      }

      novas.push({ ...foto, chave: crypto.randomUUID(), url: URL.createObjectURL(foto.arquivo) })
    }

    setOtimizando(false)
    setFotosNovas((atual) => [...atual, ...novas])
    setErroFoto(problema)
  }

  // Tira uma foto da tela. A que já estava no anúncio só sai de verdade ao salvar.
  // Recebe a chave da foto.
  // Não devolve valor.
  function tirarFoto(chave) {
    if (chave.startsWith('salva-')) {
      setFotosQueFicam((atual) => atual.filter((foto) => `salva-${foto.id}` !== chave))
      return
    }

    setFotosNovas((atual) => {
      const foto = atual.find((item) => item.chave === chave)
      if (foto) {
        URL.revokeObjectURL(foto.url)
      }
      return atual.filter((item) => item.chave !== chave)
    })
  }

  // Muda um campo do formulário.
  // Recebe o nome do campo e o valor novo.
  // Não devolve valor.
  function mudar(campo, valor) {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
    salvar.reset()
  }

  // Confere e salva. Se der certo, volta para o detalhe do anúncio.
  // Recebe o envio do formulário.
  // Não devolve valor.
  // O texto e as fotos vão juntos no useSalvarEdicao (as fotos removidas e as novas).
  function aoSalvar(evento) {
    evento.preventDefault()
    setTentou(true)

    if (errosDaEdicao(formulario).length > 0 || faltaFoto) {
      return
    }

    salvar.mutate(
      { id, formulario, fotosAntes: anuncio.listaDeFotos || [], fotosQueFicam, fotosNovas },
      { onSuccess: () => router.push(`/meus-anuncios/${id}`) },
    )
  }

  return (
    <main className="meus meu">
      <Link className="meu__voltar" href={`/meus-anuncios/${id}`}>
        <IconeVoltar />
        Voltar sem salvar
      </Link>

      <header className="meu__cabeca">
        <h1>Editar anúncio</h1>
        <p>Depois de salvar, ele volta para a análise da equipe do ISAC.</p>
      </header>

      {anuncio.status === 'ajuste' && anuncio.mensagem ? (
        <Alerta tipo="atencao" titulo={`O que a equipe pediu: ${anuncio.motivo}`}>
          {anuncio.mensagem}
        </Alerta>
      ) : null}

      {anuncio.status === 'ativo' ? (
        <Alerta tipo="informacao" titulo="Ele sai da vitrine enquanto é conferido">
          Seu anúncio está no ar. Ao salvar, ele fica em análise até a equipe aprovar de novo.
        </Alerta>
      ) : null}

      <form className="meu__formulario" onSubmit={aoSalvar} noValidate>
        <Campo id="titulo" rotulo="Título" erro={erroDoCampo(erros, 'titulo')}>
          <input id="titulo" value={formulario.titulo} maxLength={80} onChange={(e) => mudar('titulo', e.target.value)} />
        </Campo>

        <Campo id="categoria" rotulo="Categoria" erro={erroDoCampo(erros, 'categoria')}>
          <select id="categoria" value={formulario.categoria} onChange={(e) => mudar('categoria', e.target.value)}>
            <option value="">Escolha a categoria</option>
            {filtrarLigadas(CATEGORIAS_DO_ANUNCIO, ligadas, anuncio?.categoria).map((categoria) => (
              <option key={categoria.id} value={categoria.id}>{categoria.nome}</option>
            ))}
          </select>
        </Campo>

        <Campo id="preco" rotulo="Preço" erro={erroDoCampo(erros, 'preco')} ajuda="Deixe vazio para “A combinar”, ou 0 para “Grátis”.">
          <input id="preco" value={formulario.precoTexto} inputMode="decimal" onChange={(e) => mudar('precoTexto', e.target.value)} />
        </Campo>

        <Campo id="descricao" rotulo="Descrição" erro={erroDoCampo(erros, 'descricao')}>
          <textarea id="descricao" rows={4} maxLength={1000} value={formulario.descricao} onChange={(e) => mudar('descricao', e.target.value)} />
        </Campo>

        <Campo id="bairro" rotulo="Bairro" erro={erroDoCampo(erros, 'bairro')}>
          <input id="bairro" value={formulario.bairro} maxLength={60} onChange={(e) => mudar('bairro', e.target.value)} />
        </Campo>

        <SeletorFotos
          id="fotos-editar"
          fotos={fotosNaTela}
          obrigatoria={precisaDeFoto(formulario.categoria)}
          otimizando={otimizando}
          erro={erroFoto || (tentou && faltaFoto ? 'Produtos e imóveis precisam de pelo menos 1 foto.' : '')}
          onEscolher={adicionarFotos}
          onRemover={tirarFoto}
        />

        <p className="meu__whatsapp">
          <span>WhatsApp</span>
          <strong>{mascararWhatsapp(anuncio.whatsapp)}</strong>
          <span>É o número da sua conta e não muda aqui.</span>
        </p>

        {erroServidor ? (
          <Alerta tipo="erro" titulo="Não foi possível salvar">
            {erroServidor}
          </Alerta>
        ) : null}

        <Botao tipo="primario" type="submit" className="botao--largo" desabilitado={salvando}>
          {salvando ? 'Salvando…' : 'Salvar e enviar para análise'}
        </Botao>
      </form>
    </main>
  )
}

// Um campo do formulário com rótulo, ajuda e erro.
// Recebe o id do controle, o rótulo, o erro, a ajuda e o controle (input, select ou textarea).
// Devolve o bloco do campo.
function Campo({ id, rotulo, erro, ajuda, children }) {
  return (
    <div className={erro ? 'campo campo--invalido' : 'campo'}>
      <label htmlFor={id}>{rotulo}</label>
      {children}
      {ajuda ? <p className="campo__ajuda">{ajuda}</p> : null}
      {erro ? <p className="campo__erro">{erro}</p> : null}
    </div>
  )
}
