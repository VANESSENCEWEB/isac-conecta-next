'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Alerta from './Alerta.jsx'
import Botao from './Botao.jsx'
import { IconeMais, IconeSeta } from './Icones.jsx'
import { buscarCategoria } from '@/dados/categorias'
import {
  useApagarCategoria,
  useCategorias,
  useCriarCategoria,
  useLigarCategoria,
  useMoverCategoria,
  useRenomearCategoria,
} from '@/hooks/useCategorias'
import { useFiltrosStore } from '@/store/useFiltrosStore'
import { useSessaoStore } from '@/store/useSessaoStore'
import { erroDoNome, LIMITE_DO_NOME, slugDaCategoria } from '@/utils/categoriasEquipe'
import './Botao.css'
import './Conta.css'
import './Categorias.css'

// =============================================================================
// CATEGORIAS (/categorias): o CRUD da segunda entidade
// Veio da tela ListaCategorias da equipe no PI (ligar, desligar e mudar a ordem),
// com o mesmo visual. Para o CRUD completo, ganhou o que faltava lá:
//   • Create: o formulário "Nova categoria";
//   • Update: renomear (além de ligar/desligar e subir/descer, que já existiam);
//   • Delete: apagar, com confirmação. O banco não deixa apagar uma categoria
//     que ainda tem anúncios (aí a tela sugere desligar).
// Read: todo mundo vê a lista. Quem não é da equipe toca numa categoria e vai para
// a vitrine já filtrada (Zustand + useRouter). Só a equipe (papel "moderador")
// vê os botões, e quem barra de verdade é o RLS do banco.
// No PI cada mudança chamava o serviço e recarregava a lista com um contador no
// useEffect; aqui cada uma é um useMutation que invalida a chave ['categorias'].
// =============================================================================

// Formulário "Nova categoria" (só a equipe).
// Recebe a lista atual (para não repetir o nome) e se outra ação está em andamento.
// Devolve o formulário.
function NovaCategoria({ categorias, ocupado }) {
  const criar = useCriarCategoria()
  const [nome, setNome] = useState('')
  const [tentou, setTentou] = useState(false)
  const problema = tentou ? erroDoNome(nome, categorias) : ''
  const slug = slugDaCategoria(nome)

  // Confere e cria. Deu certo: limpa o campo (a lista se atualiza sozinha).
  // Recebe o envio do formulário. Não devolve valor.
  function aoCriar(evento) {
    evento.preventDefault()
    setTentou(true)

    if (erroDoNome(nome, categorias)) {
      return
    }

    criar.mutate(
      { nome, slug },
      {
        onSuccess: () => {
          setNome('')
          setTentou(false)
        },
      },
    )
  }

  return (
    <form className="categorias-nova" onSubmit={aoCriar} noValidate>
      <div className={problema ? 'campo campo--invalido' : 'campo'}>
        <label htmlFor="nova-categoria">Nova categoria</label>
        <div className="categorias-nova__linha">
          <input
            id="nova-categoria"
            value={nome}
            maxLength={LIMITE_DO_NOME}
            placeholder="Ex.: Pets"
            onChange={(evento) => {
              setNome(evento.target.value)
              criar.reset()
            }}
          />
          <Botao tipo="primario" type="submit" desabilitado={criar.isPending || ocupado}>
            <IconeMais />
            {criar.isPending ? 'Criando…' : 'Criar'}
          </Botao>
        </div>
        {slug && !problema ? (
          <p className="campo__ajuda">
            No endereço e no filtro ela vira <strong>{slug}</strong>. Entra ligada, no fim da vitrine.
          </p>
        ) : null}
        {problema ? <p className="campo__erro">{problema}</p> : null}
      </div>

      {criar.error ? (
        <Alerta tipo="erro" titulo="Não foi possível criar">
          {criar.error.message}
        </Alerta>
      ) : null}
    </form>
  )
}

// Uma linha da lista da equipe: ícone, nome, ordem, chave de ligar, renomear e apagar.
// Recebe a categoria, a posição, a lista inteira, se está ocupado e as ações de ordem/ligar.
// Devolve o item da lista.
function LinhaDaEquipe({ categoria, posicao, categorias, ocupado, onMover, onLigar }) {
  const visual = buscarCategoria(categoria.slug)
  const renomear = useRenomearCategoria()
  const apagar = useApagarCategoria()
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState(categoria.nome)
  const [confirmando, setConfirmando] = useState(false)
  const problema = editando ? erroDoNome(nome, categorias, categoria.id) : ''
  const travado = ocupado || renomear.isPending || apagar.isPending
  const erro = renomear.error?.message || apagar.error?.message || ''

  // Salva o nome novo. Deu certo: fecha o campo.
  // Recebe o envio do formulário. Não devolve valor.
  function aoRenomear(evento) {
    evento.preventDefault()

    if (problema) {
      return
    }

    renomear.mutate({ id: categoria.id, nome }, { onSuccess: () => setEditando(false) })
  }

  // Fecha o campo de nome sem salvar.
  function cancelarNome() {
    setNome(categoria.nome)
    setEditando(false)
    renomear.reset()
  }

  return (
    <li className={categoria.ativa ? 'categoria-linha' : 'categoria-linha categoria-linha--desligada'}>
      <div className="categoria-linha__topo">
        <span className={`categoria-linha__icone categoria-linha__icone--${visual.circulo}`} aria-hidden="true">
          <img src={visual.icone} alt="" width="32" height="32" />
        </span>

        {editando ? (
          <form className="categoria-linha__renomear" onSubmit={aoRenomear} noValidate>
            <label className="sr-only" htmlFor={`nome-${categoria.id}`}>
              Novo nome de {categoria.nome}
            </label>
            <input
              id={`nome-${categoria.id}`}
              value={nome}
              maxLength={LIMITE_DO_NOME}
              autoFocus
              onChange={(evento) => setNome(evento.target.value)}
            />
            <div className="categoria-linha__botoes">
              <Botao tipo="primario" type="submit" desabilitado={travado || Boolean(problema)}>
                {renomear.isPending ? 'Salvando…' : 'Salvar'}
              </Botao>
              <Botao tipo="cancelar" onClick={cancelarNome} desabilitado={renomear.isPending}>
                Cancelar
              </Botao>
            </div>
            {problema ? <p className="campo__erro">{problema}</p> : null}
          </form>
        ) : (
          <span className="categoria-linha__nome">
            <strong>{categoria.nome}</strong>
            <span>{categoria.ativa ? 'Ligada: aparece na vitrine' : 'Desligada: some da vitrine com os anúncios dela'}</span>
          </span>
        )}

        {editando ? null : (
          <>
            <span className="categoria-linha__ordem">
              <button
                type="button"
                aria-label={`Subir ${categoria.nome}`}
                disabled={travado || posicao === 0}
                onClick={() => onMover(categoria, -1)}
              >
                <IconeSeta direcao="cima" />
              </button>
              <button
                type="button"
                aria-label={`Descer ${categoria.nome}`}
                disabled={travado || posicao === categorias.length - 1}
                onClick={() => onMover(categoria, 1)}
              >
                <IconeSeta direcao="baixo" />
              </button>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={categoria.ativa}
              aria-label={`${categoria.nome} ligada`}
              className="categoria-linha__chave"
              disabled={travado}
              onClick={() => onLigar(categoria)}
            >
              <span aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {!editando && !confirmando ? (
        <div className="categoria-linha__acoes">
          <button type="button" className="categoria-linha__link" disabled={travado} onClick={() => setEditando(true)}>
            Renomear
          </button>
          <button
            type="button"
            className="categoria-linha__link categoria-linha__link--perigo"
            disabled={travado}
            onClick={() => {
              apagar.reset()
              setConfirmando(true)
            }}
          >
            Apagar
          </button>
        </div>
      ) : null}

      {confirmando ? (
        <div className="categoria-linha__confirmar" role="alertdialog" aria-label={`Apagar ${categoria.nome}?`}>
          <p>
            <strong>Apagar {categoria.nome}?</strong> Não dá para desfazer. Se ela tiver anúncios, o banco não deixa:
            nesse caso, desligue.
          </p>
          <div className="categoria-linha__botoes">
            <Botao tipo="cancelar" onClick={() => setConfirmando(false)} desabilitado={apagar.isPending}>
              Cancelar
            </Botao>
            <Botao tipo="perigo" onClick={() => apagar.mutate(categoria.id)} desabilitado={travado}>
              {apagar.isPending ? 'Apagando…' : 'Sim, apagar'}
            </Botao>
          </div>
        </div>
      ) : null}

      {erro ? <p className="campo__erro categoria-linha__erro">{erro}</p> : null}
    </li>
  )
}

// Uma linha para quem não é da equipe: toca e vai para a vitrine com o filtro.
// Recebe a categoria e a função de abrir. Devolve o item da lista.
function LinhaDeLeitura({ categoria, onAbrir }) {
  const visual = buscarCategoria(categoria.slug)

  return (
    <li>
      <button type="button" className="categoria-linha categoria-linha--leitura" onClick={() => onAbrir(categoria)}>
        <span className="categoria-linha__topo">
          <span className={`categoria-linha__icone categoria-linha__icone--${visual.circulo}`} aria-hidden="true">
            <img src={visual.icone} alt="" width="32" height="32" />
          </span>
          <span className="categoria-linha__nome">
            <strong>{categoria.nome}</strong>
            <span>Ver os anúncios na vitrine</span>
          </span>
          <span className="categoria-linha__seta" aria-hidden="true">
            <IconeSeta direcao="direita" />
          </span>
        </span>
      </button>
    </li>
  )
}

// Página Categorias.
// Não recebe propriedades.
// Devolve a lista (com os controles, para a equipe).
export default function ListaCategorias() {
  const router = useRouter()
  const papel = useSessaoStore((estado) => estado.conta?.papel)
  const equipe = papel === 'moderador'
  const escolherCategoria = useFiltrosStore((estado) => estado.escolherCategoria)
  const mudarBusca = useFiltrosStore((estado) => estado.mudarBusca)
  const { data: categorias = [], isPending, error, refetch } = useCategorias()
  const mover = useMoverCategoria()
  const ligar = useLigarCategoria()
  const ocupado = mover.isPending || ligar.isPending
  const erroDaLista = mover.error?.message || ligar.error?.message || ''
  // Quem não é da equipe só vê as ligadas (o banco já faz isso; aqui é para a equipe também
  // ver na contagem quantas estão no ar).
  const visiveis = equipe ? categorias : categorias.filter((categoria) => categoria.ativa)
  const ligadas = categorias.filter((categoria) => categoria.ativa).length

  // Abre a vitrine já filtrada pela categoria escolhida.
  // Recebe a categoria. Não devolve valor.
  function abrirNaVitrine(categoria) {
    mudarBusca('')
    escolherCategoria(categoria.slug)
    router.push('/')
  }

  return (
    <main className="equipe categorias">
      <header className="equipe__cabeca">
        <p className="equipe__olho">{equipe ? 'EQUIPE ISAC · CATEGORIAS' : 'CATEGORIAS'}</p>
        <h1>Categorias</h1>
        <p>
          {isPending
            ? 'Carregando…'
            : equipe
              ? `${ligadas} de ${categorias.length} ligadas · a ordem aqui é a ordem da vitrine`
              : 'Escolha uma categoria para ver os anúncios dela.'}
        </p>
      </header>

      {error ? (
        <Alerta tipo="erro" titulo="Não foi possível carregar as categorias">
          {error.message}{' '}
          <button type="button" className="categoria-linha__link" onClick={() => refetch()}>
            Tentar de novo
          </button>
        </Alerta>
      ) : null}

      {equipe && !isPending && !error ? <NovaCategoria categorias={categorias} ocupado={ocupado} /> : null}

      {erroDaLista ? (
        <Alerta tipo="erro" titulo="Não deu certo">
          {erroDaLista}
        </Alerta>
      ) : null}

      <ul className="categorias-lista" aria-busy={isPending || ocupado}>
        {visiveis.map((categoria, posicao) =>
          equipe ? (
            <LinhaDaEquipe
              key={categoria.id}
              categoria={categoria}
              posicao={posicao}
              categorias={categorias}
              ocupado={ocupado}
              onMover={(item, direcao) => {
                ligar.reset()
                mover.mutate({ id: item.id, direcao })
              }}
              onLigar={(item) => {
                mover.reset()
                ligar.mutate({ id: item.id, ativa: !item.ativa })
              }}
            />
          ) : (
            <LinhaDeLeitura key={categoria.id} categoria={categoria} onAbrir={abrirNaVitrine} />
          ),
        )}
      </ul>

      {equipe ? (
        <p className="equipe__nota">
          Desligar não apaga nada: os anúncios voltam para a vitrine quando a categoria for ligada de novo.
          Uma categoria nova usa o ícone de “Todos” até ganhar um ícone próprio em src/dados/categorias.js.
        </p>
      ) : null}
    </main>
  )
}
