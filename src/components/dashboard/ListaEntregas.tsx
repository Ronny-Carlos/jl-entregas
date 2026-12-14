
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
  pegarEntrega: (id: number) => Promise<void>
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

const painel =
  'rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5'

const textoSecundario = 'text-gray-500 dark:text-zinc-400'

const campo =
  'w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-3 text-sm text-[var(--foreground)] outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:placeholder:text-zinc-500'

export default function ListaEntregas({
  entregas,
  pesquisa,
  setPesquisa,
  perfil,
  atualizarStatus,
  pegarEntrega,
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
  const [pegandoEntrega, setPegandoEntrega] = useState(false)

  useEffect(() => {
    if (!entregaSelecionada) return

    const atualizada = entregas.find(
      item => item.id === entregaSelecionada.id
    )

    setEntregaSelecionada(atualizada || null)
  }, [entregas, entregaSelecionada?.id])

  useEffect(() => {
    if (!entregaSelecionada) return

    setStatusSelecionado(entregaSelecionada.status || '')
    setJustificativaStatus('')
  }, [entregaSelecionada?.id, entregaSelecionada?.status])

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
            .map(item => item.alterado_por)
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

  async function confirmarPegarEntrega() {
    if (!entregaSelecionada || pegandoEntrega) return

    setPegandoEntrega(true)
    try {
      await pegarEntrega(entregaSelecionada.id)
    } finally {
      setPegandoEntrega(false)
    }
  }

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

    if (exigeJustificativa && !justificativaStatus.trim()) return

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

  const entregasFiltradas = entregas.filter(entrega => {
    const termo = pesquisa.toLowerCase().trim()

    const correspondePesquisa =
      entrega.cliente?.toLowerCase().includes(termo) ||
      String(entrega.codigo_pedido || '').toLowerCase().includes(termo) ||
      String(entrega.telefone || '').toLowerCase().includes(termo)

    const correspondeStatus =
      filtroStatus === 'Todos' || entrega.status === filtroStatus

    return correspondePesquisa && correspondeStatus
  })

  const totalEntregas = entregas.length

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
      <section className="min-w-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl sm:p-6">
        <button
          type="button"
          onClick={() => setEntregaSelecionada(null)}
          className="mb-6 text-sm font-semibold text-blue-600 transition hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
        >
          ← Voltar para entregas
        </button>

        <div className="mb-6 flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-2xl font-bold text-[var(--foreground)]">
              Detalhes da entrega
            </h2>
            <p className={`mt-1 break-words text-sm ${textoSecundario}`}>
              Venda: {entrega.codigo_pedido || 'Sem código'}
            </p>
          </div>

          <StatusEntrega status={entrega.status} />
        </div>

        <div className={`grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 ${painel}`}>
          {[
            ['Cliente', entrega.cliente || '—'],
            ['Código da venda', entrega.codigo_pedido || '—'],
            ['Telefone / WhatsApp', entrega.telefone || 'Não informado'],
            ['Endereço de entrega', entrega.endereco || '—'],
            ['Produto', entrega.produto || '—'],
            ['Entregador responsável', entrega.entregador || 'Ainda não assumida'],
            [
              'Data e hora do cadastro',
              entrega.created_at
                ? new Date(entrega.created_at).toLocaleString('pt-BR')
                : '—',
            ],
          ].map(([titulo, valor]) => (
            <div key={titulo} className="min-w-0">
              <p className={`text-xs ${textoSecundario}`}>{titulo}</p>
              <p className="mt-1 break-words font-semibold text-[var(--foreground)] [overflow-wrap:anywhere]">
                {valor}
              </p>
            </div>
          ))}

          <div className="min-w-0 sm:col-span-2">
            <p className={`text-xs ${textoSecundario}`}>Observação</p>
            <p className="mt-1 break-words font-semibold text-[var(--foreground)] [overflow-wrap:anywhere]">
              {entrega.observacao || 'Nenhuma observação'}
            </p>
          </div>
        </div>

        <div className={`mt-5 ${painel}`}>
          <h3 className="font-semibold text-[var(--foreground)]">
            Documento da venda
          </h3>

          {entrega.arquivo_venda_path ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="break-all text-sm text-[var(--foreground)]">
                  {entrega.arquivo_venda_nome || 'Arquivo anexado'}
                </p>
                <p className={`mt-1 text-xs ${textoSecundario}`}>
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
            <p className={`mt-2 text-sm ${textoSecundario}`}>
              Nenhum documento anexado a esta entrega.
            </p>
          )}
        </div>

        {perfil?.cargo === 'entregador' && entrega.status === 'Pendente' && !String(entrega.entregador || '').trim() && (
          <div className={`mt-5 ${painel}`}>
            <h3 className="font-semibold text-[var(--foreground)]">Esta entrega está disponível</h3>
            <p className={`mt-1 text-sm ${textoSecundario}`}>Ao assumir, seu nome será registrado como responsável e o status passará para Em separação.</p>
            <button type="button" onClick={confirmarPegarEntrega} disabled={pegandoEntrega} className="mt-4 rounded-lg bg-green-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50">
              {pegandoEntrega ? 'Assumindo...' : 'Pegar entrega'}
            </button>
          </div>
        )}

        <div className={`mt-6 ${painel}`}>
          <h3 className="mb-5 text-lg font-bold text-[var(--foreground)]">
            Histórico de movimentações
          </h3>

          {carregandoHistorico ? (
            <p className={`text-sm ${textoSecundario}`}>
              Carregando histórico...
            </p>
          ) : erroHistorico ? (
            <p className="text-sm text-red-600 dark:text-red-400">
              Não foi possível carregar o histórico. Tente novamente.
            </p>
          ) : historico.length === 0 ? (
            <p className={`text-sm ${textoSecundario}`}>
              Nenhuma movimentação registrada ainda.
            </p>
          ) : (
            <div className="relative ml-2 flex flex-col">
              {historico.map((item, index) => {
                const usuario = usuariosHistorico.find(
                  perfil => perfil.id === item.alterado_por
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
                        className={`z-10 mt-1 h-3 w-3 shrink-0 rounded-full ${corStatus} ring-4 ring-[var(--background)]`}
                      />

                      {index !== historico.length - 1 && (
                        <span className="absolute top-4 h-full w-px bg-[var(--border)]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold text-[var(--foreground)]">
                        {item.status_anterior || 'Cadastro'} → {item.status_novo}
                      </p>

                      <p className={`mt-1 text-xs ${textoSecundario}`}>
                        {new Date(item.alterado_em).toLocaleString('pt-BR')}
                      </p>

                      <p className={`mt-2 text-sm ${textoSecundario}`}>
                        Responsável: {usuario?.nome || 'Usuário não identificado'}
                      </p>

                      {usuario?.cargo && (
                        <span className="mt-1 inline-block rounded-md bg-[var(--surface)] px-2 py-1 text-xs text-[var(--foreground)]">
                          {usuario.cargo}
                        </span>
                      )}

                      {item.justificativa && (
                        <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
                          <p className={`text-xs font-semibold ${textoSecundario}`}>
                            Justificativa
                          </p>
                          <p className="mt-1 break-words text-sm text-[var(--foreground)]">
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

        <div className={`mt-6 ${painel}`}>
          <h3 className="mb-2 text-lg font-bold text-[var(--foreground)]">
            Atualizar situação
          </h3>

          <p className={`mb-4 text-sm ${textoSecundario}`}>
            Selecione a nova situação da entrega e confirme a alteração.
          </p>

          <div className="flex flex-wrap gap-2">
            {opcoesStatus.map(status => {
              const selecionado = statusSelecionado === status

              return (
                <label
                  key={status}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 transition ${
                    selecionado
                      ? 'border-blue-500 bg-blue-500/10 text-blue-700 dark:text-blue-300'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:border-blue-400'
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
                className="mb-2 block text-sm font-semibold text-[var(--foreground)]"
              >
                Justificativa obrigatória
              </label>

              <textarea
                id="justificativa-status"
                value={justificativaStatus}
                onChange={e => setJustificativaStatus(e.target.value)}
                placeholder="Informe o motivo pelo qual a entrega não foi realizada..."
                rows={3}
                disabled={atualizandoStatus}
                className={campo}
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
            <p className={`mt-3 text-xs ${textoSecundario}`}>
              Selecione uma situação diferente da atual para continuar.
            </p>
          )}
        </div>

        {perfil?.cargo !== 'entregador' && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border)] pt-5">
            <button
              type="button"
              onClick={() => editarEntrega(entrega)}
              className="rounded-lg bg-yellow-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-yellow-700"
            >
              Editar entrega
            </button>

            {perfil?.cargo === 'master' && (
              <button
                type="button"
                onClick={() => excluirEntrega(entrega)}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                Excluir entrega
              </button>
            )}
          </div>
        )}
      </section>
    )
  }

  return (
    <section className="min-w-0 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xl transition-colors sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-[var(--foreground)] sm:text-2xl">
            Entregas cadastradas
          </h2>
          <p className={`mt-1 text-xs sm:text-sm ${textoSecundario}`}>
            Consulte e acompanhe os pedidos.
          </p>
        </div>

        <div className="shrink-0 rounded-lg bg-[var(--background)] px-3 py-2 md:hidden">
          <p className={`text-[10px] ${textoSecundario}`}>Total</p>
          <p className="text-lg font-bold text-[var(--foreground)]">
            {totalEntregas}
          </p>
        </div>

        <div className="hidden rounded-xl bg-[var(--background)] px-4 py-3 md:block">
          <p className={`text-xs ${textoSecundario}`}>Total de entregas</p>
          <p className="text-2xl font-bold text-[var(--foreground)]">
            {totalEntregas}
          </p>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="relative min-w-0">
          <input
            type="text"
            placeholder="Pesquisar por cliente, telefone ou código da venda..."
            value={pesquisa}
            onChange={e => setPesquisa(e.target.value)}
            className={`${campo} pr-12`}
          />

          {pesquisa && (
            <button
              type="button"
              onClick={() => setPesquisa('')}
              aria-label="Limpar pesquisa"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        <select
          value={filtroStatus}
          onChange={e => setFiltroStatus(e.target.value)}
          className={campo}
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

      <p className={`mb-4 text-sm ${textoSecundario}`}>
        {entregasFiltradas.length} resultado(s)
      </p>

      <div className="flex flex-col gap-4 overflow-y-visible pr-1 md:max-h-[650px] md:overflow-y-auto">
        {entregasFiltradas.map(entrega => (
          <button
            key={entrega.id}
            type="button"
            onClick={() => setEntregaSelecionada(entrega)}
            className="w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 text-left transition hover:border-blue-400 hover:shadow-md sm:p-5"
          >
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Cliente
                </p>

                <p className="mt-1 break-words text-base font-bold text-[var(--foreground)] sm:text-lg [overflow-wrap:anywhere]">
                  {entrega.cliente || 'Cliente não informado'}
                </p>
              </div>

              <div className="self-start">
                <StatusEntrega status={entrega.status} />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-4 sm:grid-cols-2">
              <div className="min-w-0">
                <p className={`text-xs ${textoSecundario}`}>Telefone</p>
                <p className="mt-1 break-words text-sm text-[var(--foreground)]">
                  {entrega.telefone || 'Não informado'}
                </p>
              </div>

              <div className="min-w-0">
                <p className={`text-xs ${textoSecundario}`}>Código da venda</p>
                <p className="mt-1 break-words text-sm font-semibold text-[var(--foreground)] [overflow-wrap:anywhere]">
                  {entrega.codigo_pedido || 'Sem código'}
                </p>
              </div>

              {entrega.entregador && (
                <div className="min-w-0">
                  <p className={`text-xs ${textoSecundario}`}>Entregador responsável</p>
                  <p className="mt-1 break-words text-sm font-semibold text-[var(--foreground)]">{entrega.entregador}</p>
                </div>
              )}

              {entrega.produto && (
                <div className="min-w-0 sm:col-span-2">
                  <p className={`text-xs ${textoSecundario}`}>Produto</p>
                  <p className="mt-1 break-words text-sm text-[var(--foreground)]">
                    {entrega.produto}
                  </p>
                </div>
              )}

              {entrega.created_at && (
                <div className="min-w-0">
                  <p className={`text-xs ${textoSecundario}`}>Data do cadastro</p>
                  <p className="mt-1 text-sm text-[var(--foreground)]">
                    {new Date(entrega.created_at).toLocaleString('pt-BR')}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
              {entrega.arquivo_venda_path ? (
                <span className="text-xs font-medium text-green-600 dark:text-green-400">
                  📎 Documento anexado
                </span>
              ) : (
                <span className={`text-xs ${textoSecundario}`}>
                  Sem documento anexado
                </span>
              )}

              <span className="text-sm font-bold text-blue-600 dark:text-blue-400">
                Ver detalhes →
              </span>
            </div>
          </button>
        ))}

        {entregasFiltradas.length === 0 && (
          <div className="rounded-xl border border-dashed border-[var(--border)] p-8 text-center">
            <p className="font-semibold text-[var(--foreground)]">
              Nenhuma entrega encontrada
            </p>
            <p className={`mt-1 text-sm ${textoSecundario}`}>
              Tente alterar a pesquisa ou o filtro de status.
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
