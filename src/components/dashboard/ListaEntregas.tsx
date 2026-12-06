
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import StatusEntrega from './StatusEntrega'
import toast from 'react-hot-toast'

type Props = {
  entregas: any[]
  pesquisa: string
  setPesquisa: (value: string) => void
  perfil: any
  atualizarStatus: (
    id: number,
    status: string,
    justificativa?: string
  ) => Promise<void>
  editarEntrega: (entrega: any) => void
  excluirEntrega: (entrega: any) => void
}

const opcoesStatus = [
  'Em separação',
  'Em rota',
  'Entregue',
  'Não entregue',
  'Cancelado',
]

export default function ListaEntregas({
  entregas,
  pesquisa,
  setPesquisa,
  perfil,
  atualizarStatus,
  editarEntrega,
  excluirEntrega,
}: Props) {
  const [filtroStatus, setFiltroStatus] = useState('Todos')
  const [entregaSelecionada, setEntregaSelecionada] = useState<any>(null)

  const [historico, setHistorico] = useState<any[]>([])
  const [usuariosHistorico, setUsuariosHistorico] = useState<any[]>([])
  const [carregandoHistorico, setCarregandoHistorico] = useState(false)
  const [erroHistorico, setErroHistorico] = useState(false)

  const [statusSelecionado, setStatusSelecionado] = useState('')
  const [justificativaStatus, setJustificativaStatus] = useState('')
  const [atualizandoStatus, setAtualizandoStatus] = useState(false)
  const [abrindoArquivo, setAbrindoArquivo] = useState(false)

  // Mantém os dados da entrega selecionada atualizados
  useEffect(() => {
    if (!entregaSelecionada) return

    const atualizada = entregas.find(
      (item) => item.id === entregaSelecionada.id
    )

    if (atualizada) {
      setEntregaSelecionada(atualizada)
    } else {
      setEntregaSelecionada(null)
    }
  }, [entregas, entregaSelecionada?.id])

  // Atualiza a opção selecionada quando o status mudar
  useEffect(() => {
    if (!entregaSelecionada) return

    setStatusSelecionado(entregaSelecionada.status || '')
    setJustificativaStatus('')
  }, [entregaSelecionada?.id, entregaSelecionada?.status])

  // Busca o histórico da entrega selecionada
  useEffect(() => {
    if (!entregaSelecionada) {
      setHistorico([])
      setUsuariosHistorico([])
      return
    }

    let ativo = true

    async function carregarHistorico() {
      setCarregandoHistorico(true)
      setErroHistorico(false)
      setHistorico([])
      setUsuariosHistorico([])

      const { data, error } = await supabase
        .from('historico_entregas')
        .select('*')
        .eq('entrega_id', entregaSelecionada.id)
        .order('alterado_em', { ascending: false })

      if (error) {
        console.error('Erro ao buscar histórico:', error)

        if (ativo) {
          setErroHistorico(true)
          setCarregandoHistorico(false)
        }

        return
      }

      const registros = data || []

      const idsUsuarios = [
        ...new Set(
          registros
            .map((item) => item.alterado_por)
            .filter(Boolean)
        ),
      ]

      let perfis: any[] = []

      if (idsUsuarios.length > 0) {
        const { data: dadosPerfis, error: erroPerfis } = await supabase
          .from('perfis')
          .select('id, nome, cargo')
          .in('id', idsUsuarios)

        if (erroPerfis) {
          console.error('Erro ao buscar usuários:', erroPerfis)
        } else {
          perfis = dadosPerfis || []
        }
      }

      if (ativo) {
        setHistorico(registros)
        setUsuariosHistorico(perfis)
        setCarregandoHistorico(false)
      }
    }

    carregarHistorico()

    return () => {
      ativo = false
    }
  }, [entregaSelecionada?.id])

  // Abre o documento privado da venda
  async function visualizarArquivo(entrega: any) {
    if (!entrega.arquivo_venda_path) {
      toast.error('Esta entrega não possui arquivo anexado.')
      return
    }

    setAbrindoArquivo(true)

    try {
      const { data, error } = await supabase.storage
        .from('arquivos-vendas')
        .createSignedUrl(entrega.arquivo_venda_path, 60)

      if (error || !data?.signedUrl) {
        console.error('Erro ao gerar acesso ao arquivo:', error)
        toast.error('Não foi possível abrir o arquivo.')
        return
      }

      window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
    } catch (error) {
      console.error('Erro ao visualizar arquivo:', error)
      toast.error('Erro ao abrir o documento.')
    } finally {
      setAbrindoArquivo(false)
    }
  }

  async function confirmarAtualizacaoStatus() {
    if (!entregaSelecionada || !statusSelecionado) return

    if (statusSelecionado === entregaSelecionada.status) return

    const exigeJustificativa = [
      'Não entregue',
      'Cancelado',
    ].includes(statusSelecionado)

    if (exigeJustificativa && !justificativaStatus.trim()) {
      return
    }

    setAtualizandoStatus(true)

    try {
      await atualizarStatus(
        entregaSelecionada.id,
        statusSelecionado,
        justificativaStatus.trim()
      )
    } finally {
      setAtualizandoStatus(false)
    }
  }

  const entregasFiltradas = entregas.filter((entrega) => {
    const termo = pesquisa.toLowerCase().trim()

    const correspondePesquisa =
      entrega.cliente?.toLowerCase().includes(termo) ||
      String(entrega.codigo_pedido || '').toLowerCase().includes(termo) ||
      String(entrega.telefone || '').toLowerCase().includes(termo)

    const correspondeStatus =
      filtroStatus === 'Todos' || entrega.status === filtroStatus

    return correspondePesquisa && correspondeStatus
  })

  // Tela de detalhes da entrega
  if (entregaSelecionada) {
    const entrega = entregaSelecionada

    const exigeJustificativa = [
      'Não entregue',
      'Cancelado',
    ].includes(statusSelecionado)

    const justificativaValida = justificativaStatus.trim().length > 0

    const podeConfirmar =
      statusSelecionado !== '' &&
      statusSelecionado !== entrega.status &&
      (!exigeJustificativa || justificativaValida) &&
      !atualizandoStatus

    return (
      <section className="min-w-0 rounded-2xl border border-zinc-700 bg-zinc-800 p-4 shadow-xl sm:p-6">
        <button
          onClick={() => setEntregaSelecionada(null)}
          className="mb-6 text-sm font-semibold text-blue-400 transition hover:text-blue-300"
        >
          ← Voltar para entregas
        </button>

        <div className="mb-6 flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold">Detalhes da entrega</h2>

            <p className="mt-1 break-words text-sm text-zinc-400 [overflow-wrap:anywhere]">
              Venda: {entrega.codigo_pedido || 'Sem código'}
            </p>
          </div>

          <StatusEntrega status={entrega.status} />
        </div>

        {/* Informações da entrega */}
        <div className="grid min-w-0 grid-cols-1 gap-5 rounded-xl border border-zinc-700 bg-zinc-900 p-4 sm:grid-cols-2 sm:p-5">
          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Cliente</p>
            <p className="mt-1 break-words font-semibold [overflow-wrap:anywhere]">
              {entrega.cliente || '—'}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Código da venda</p>
            <p className="mt-1 break-words font-semibold [overflow-wrap:anywhere]">
              {entrega.codigo_pedido || '—'}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Telefone / WhatsApp</p>
            <p className="mt-1 break-words font-semibold [overflow-wrap:anywhere]">
              {entrega.telefone || 'Não informado'}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Endereço de entrega</p>
            <p className="mt-1 break-words font-semibold [overflow-wrap:anywhere]">
              {entrega.endereco || '—'}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Produto</p>
            <p className="mt-1 break-words font-semibold [overflow-wrap:anywhere]">
              {entrega.produto || '—'}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs text-zinc-400">
              Data e hora do cadastro
            </p>
            <p className="mt-1 font-semibold">
              {entrega.created_at
                ? new Date(entrega.created_at).toLocaleString('pt-BR')
                : '—'}
            </p>
          </div>

          <div className="min-w-0 sm:col-span-2">
            <p className="text-xs text-zinc-400">Observação</p>
            <p className="mt-1 break-words font-semibold [overflow-wrap:anywhere]">
              {entrega.observacao || 'Nenhuma observação'}
            </p>
          </div>
        </div>

        {/* Documento da venda */}
        <div className="mt-5 rounded-xl border border-zinc-700 bg-zinc-900 p-4">
          <p className="text-sm font-semibold text-white">
            Documento da venda
          </p>

          {entrega.arquivo_venda_path ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="break-all text-sm text-zinc-300">
                  {entrega.arquivo_venda_nome || 'Arquivo anexado'}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Documento armazenado com acesso privado.
                </p>
              </div>

              <button
                type="button"
                onClick={() => visualizarArquivo(entrega)}
                disabled={abrindoArquivo}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {abrindoArquivo ? 'Abrindo...' : 'Visualizar arquivo'}
              </button>
            </div>
          ) : (
            <p className="mt-2 text-sm text-zinc-400">
              Nenhum documento anexado a esta entrega.
            </p>
          )}
        </div>

        {/* Histórico em linha do tempo */}
        <div className="mt-6 rounded-xl border border-zinc-700 bg-zinc-900 p-4 sm:p-5">
          <h3 className="mb-5 text-lg font-bold">
            Histórico de movimentações
          </h3>

          {carregandoHistorico ? (
            <p className="text-sm text-zinc-400">
              Carregando histórico...
            </p>
          ) : erroHistorico ? (
            <p className="text-sm text-red-400">
              Não foi possível carregar o histórico. Tente novamente.
            </p>
          ) : historico.length === 0 ? (
            <p className="text-sm text-zinc-400">
              Nenhuma movimentação registrada ainda.
            </p>
          ) : (
            <div className="relative ml-2 flex flex-col">
              {historico.map((item, index) => {
                const usuario = usuariosHistorico.find(
                  (p) => p.id === item.alterado_por
                )

                const corStatus =
                  item.status_novo === 'Entregue'
                    ? 'bg-green-500'
                    : item.status_novo === 'Em rota'
                      ? 'bg-blue-500'
                      : item.status_novo === 'Em separação'
                        ? 'bg-yellow-500'
                        : item.status_novo === 'Não entregue'
                          ? 'bg-red-500'
                          : item.status_novo === 'Cancelado'
                            ? 'bg-zinc-500'
                            : 'bg-yellow-500'

                return (
                  <div
                    key={item.id}
                    className="relative flex gap-4 pb-6 last:pb-0"
                  >
                    <div className="relative flex flex-col items-center">
                      <span
                        className={`z-10 mt-1 h-3 w-3 shrink-0 rounded-full ${corStatus} ring-4 ring-zinc-900`}
                      />

                      {index !== historico.length - 1 && (
                        <span className="absolute top-4 h-full w-px bg-zinc-700" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold text-white">
                        {item.status_anterior || 'Cadastro'} → {item.status_novo}
                      </p>

                      <p className="mt-1 text-xs text-zinc-400">
                        {new Date(item.alterado_em).toLocaleString('pt-BR')}
                      </p>

                      <p className="mt-2 text-sm text-zinc-300">
                        Responsável: {usuario?.nome || 'Usuário não identificado'}
                      </p>

                      {usuario?.cargo && (
                        <span className="mt-1 inline-block rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-400">
                          {usuario.cargo}
                        </span>
                      )}

                      {item.justificativa && (
                        <div className="mt-3 rounded-lg border border-zinc-700 bg-zinc-800 p-3">
                          <p className="text-xs font-semibold text-zinc-400">
                            Justificativa
                          </p>
                          <p className="mt-1 break-words text-sm text-zinc-200">
                            {item.justificativa}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Atualização de situação */}
        <div className="mt-6 rounded-xl border border-zinc-700 bg-zinc-900 p-4 sm:p-5">
          <h3 className="mb-2 text-lg font-bold">
            Atualizar situação
          </h3>

          <p className="mb-4 text-sm text-zinc-400">
            Selecione a nova situação da entrega e confirme a alteração.
          </p>

          <div className="flex flex-wrap gap-2">
            {opcoesStatus.map((status) => {
              const selecionado = statusSelecionado === status

              return (
                <label
                  key={status}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 transition ${selecionado
                      ? 'border-blue-500 bg-blue-500/10 text-white'
                      : 'border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-500'
                    }`}
                >
                  <input
                    type="radio"
                    name="status-entrega"
                    value={status}
                    checked={selecionado}
                    onChange={() => {
                      setStatusSelecionado(status)
                      setJustificativaStatus('')
                    }}
                    disabled={atualizandoStatus}
                    className="h-4 w-4 accent-blue-500"
                  />

                  <span className="whitespace-nowrap text-xs font-semibold sm:text-sm">
                    {status}
                  </span>
                </label>
              )
            })}
          </div>

          {exigeJustificativa && (
            <div className="mt-4">
              <label
                htmlFor="justificativa-status"
                className="mb-2 block text-sm font-semibold text-zinc-300"
              >
                Justificativa obrigatória
              </label>

              <textarea
                id="justificativa-status"
                value={justificativaStatus}
                onChange={(e) => setJustificativaStatus(e.target.value)}
                placeholder="Informe o motivo pelo qual a entrega não foi realizada..."
                rows={3}
                disabled={atualizandoStatus}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-3 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-blue-500"
              />
            </div>
          )}

          <button
            type="button"
            onClick={confirmarAtualizacaoStatus}
            disabled={!podeConfirmar}
            className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
          >
            {atualizandoStatus ? 'Atualizando...' : 'Confirmar alteração'}
          </button>

          {statusSelecionado === entrega.status && (
            <p className="mt-3 text-xs text-zinc-500">
              Selecione uma situação diferente da atual para continuar.
            </p>
          )}
        </div>

        {/* Ações conforme o perfil */}
        {perfil?.cargo !== 'entregador' && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-zinc-700 pt-5">
            <button
              onClick={() => editarEntrega(entrega)}
              className="rounded-lg bg-yellow-600 px-4 py-2 text-sm font-semibold transition hover:bg-yellow-700"
            >
              Editar entrega
            </button>

            {perfil?.cargo === 'master' && (
              <button
                onClick={() => excluirEntrega(entrega)}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold transition hover:bg-red-700"
              >
                Excluir entrega
              </button>
            )}
          </div>
        )}
      </section>
    )
  }

  // Lista de entregas
  return (
    <section className="min-w-0 w-full rounded-2xl border border-zinc-700 bg-zinc-800 p-4 shadow-xl sm:p-6">
      {/* CABEÇALHO DA LISTA DE ENTREGAS */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-white sm:text-2xl">
            Entregas cadastradas
          </h2>
          <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
            Consulte e acompanhe os pedidos.
          </p>
        </div>

        {/* Contador compacto no celular */}
        <div className="shrink-0 rounded-lg bg-zinc-900 px-3 py-2 md:hidden">
          <p className="text-[10px] text-zinc-400">Total</p>
          <p className="text-lg font-bold text-white">{entregas.length}</p>
        </div>

        {/* Cartão original no computador */}
        <div className="hidden rounded-xl bg-zinc-900 px-4 py-3 md:block">
          <p className="text-xs text-zinc-400">Total de entregas</p>
          <p className="text-2xl font-bold">{entregas.length}</p>
        </div>
      </div>

      {/* Pesquisa e filtro */}
      <div className="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative min-w-0">
          <input
            type="text"
            placeholder="Pesquisar por cliente, telefone ou código da venda..."
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3.5 pr-12 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />

          {pesquisa && (
            <button
              type="button"
              onClick={() => setPesquisa('')}
              aria-label="Limpar pesquisa"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-zinc-400 transition hover:bg-zinc-700 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          className="w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3.5 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
        >
          <option value="Todos">Todos os status</option>
          <option value="Pendente">Pendente</option>
          <option value="Em separação">Em separação</option>
          <option value="Em rota">Em rota</option>
          <option value="Entregue">Entregue</option>
          <option value="Não entregue">Não entregue</option>
          <option value="Cancelado">Cancelado</option>
        </select>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-zinc-400">
          {entregasFiltradas.length} resultado(s)
        </p>
      </div>

      {/* Cartões das entregas */}

      {/* Cartões das entregas */}
      <div className="flex flex-col gap-4 overflow-y-visible pr-1 md:max-h-[650px] md:overflow-y-auto">
        {entregasFiltradas.map((entrega) => (
          <button
            key={entrega.id}
            onClick={() => setEntregaSelecionada(entrega)}
            className="w-full min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 p-4 text-left transition hover:border-blue-500 hover:bg-zinc-900/70 sm:p-5"
          >
            {/* Cliente e status */}
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                  Cliente
                </p>

                <p className="mt-1 break-words text-base font-bold text-white sm:text-lg [overflow-wrap:anywhere]">
                  {entrega.cliente || 'Cliente não informado'}
                </p>
              </div>

              <div className="self-start">
                <StatusEntrega status={entrega.status} />
              </div>
            </div>

            {/* Informações adicionais */}
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-zinc-800 pt-4 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="text-xs text-zinc-500">Telefone</p>
                <p className="mt-1 break-words text-sm text-zinc-300">
                  {entrega.telefone || 'Não informado'}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-xs text-zinc-500">Código da venda</p>
                <p className="mt-1 break-words text-sm font-semibold text-zinc-200 [overflow-wrap:anywhere]">
                  {entrega.codigo_pedido || 'Sem código'}
                </p>
              </div>

              {entrega.produto && (
                <div className="min-w-0 sm:col-span-2">
                  <p className="text-xs text-zinc-500">Produto</p>
                  <p className="mt-1 break-words text-sm text-zinc-300">
                    {entrega.produto}
                  </p>
                </div>
              )}

              {entrega.created_at && (
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500">Data do cadastro</p>
                  <p className="mt-1 text-sm text-zinc-300">
                    {new Date(entrega.created_at).toLocaleString('pt-BR')}
                  </p>
                </div>
              )}
            </div>

            {/* Documento e acesso aos detalhes */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-3">
              {entrega.arquivo_venda_path ? (
                <span className="text-xs font-medium text-green-400">
                  📎 Documento anexado
                </span>
              ) : (
                <span className="text-xs text-zinc-500">
                  Sem documento anexado
                </span>
              )}

              <span className="text-sm font-bold text-blue-400">
                Ver detalhes →
              </span>
            </div>
          </button>
        ))}

        {entregasFiltradas.length === 0 && (
          <div className="rounded-xl border border-dashed border-zinc-700 p-8 text-center">
            <p className="font-semibold text-zinc-300">
              Nenhuma entrega encontrada
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              Tente alterar a pesquisa ou o filtro de status.
            </p>
          </div>
        )}
      </div>

    </section>
  )
}
