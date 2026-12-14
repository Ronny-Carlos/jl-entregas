
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import GraficosRelatorios from '@/components/dashboard/GraficosRelatorios'

type Entrega = {
  id: number
  status: string
  created_at: string
  entregador?: string | null
}

const periodos = [
  { label: '3 dias', valor: '3' },
  { label: '7 dias', valor: '7' },
  { label: '15 dias', valor: '15' },
  { label: '20 dias', valor: '20' },
  { label: '30 dias', valor: '30' },
]

function dataLocal(data: Date) {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')

  return `${ano}-${mes}-${dia}`
}

function adicionarDias(data: string, quantidade: number) {
  const [ano, mes, dia] = data.split('-').map(Number)
  const resultado = new Date(ano, mes - 1, dia)
  resultado.setDate(resultado.getDate() + quantidade)

  return dataLocal(resultado)
}

export default function RelatoriosPage() {
  const [periodo, setPeriodo] = useState('7')
  const [dataInicial, setDataInicial] = useState('')
  const [dataFinal, setDataFinal] = useState('')
  const [entregas, setEntregas] = useState<Entrega[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [empresaId, setEmpresaId] = useState('')

  // Identifica a empresa do usuário conectado
  useEffect(() => {
    async function buscarEmpresa() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setErro('Usuário não autenticado.')
        setCarregando(false)
        return
      }

      const { data, error } = await supabase
        .from('perfis')
        .select('empresa_id')
        .eq('id', user.id)
        .single()

      if (error || !data?.empresa_id) {
        setErro('Não foi possível identificar sua empresa.')
        setCarregando(false)
        return
      }

      setEmpresaId(data.empresa_id)
    }

    buscarEmpresa()
  }, [])

  // Consulta as entregas conforme o período selecionado
  useEffect(() => {
    if (!empresaId) return

    if (periodo === 'personalizado' && (!dataInicial || !dataFinal)) {
      setEntregas([])
      setCarregando(false)
      return
    }

    async function buscarRelatorio() {
      setCarregando(true)
      setErro('')

      const hoje = dataLocal(new Date())

      const inicio =
        periodo === 'personalizado'
          ? dataInicial
          : adicionarDias(hoje, -(Number(periodo) - 1))

      const fim =
        periodo === 'personalizado'
          ? dataFinal
          : hoje

      const { data, error } = await supabase
        .from('entregas')
        .select('*')
        .eq('empresa_id', empresaId)
        .gte('created_at', `${inicio}T00:00:00`)
        .lt('created_at', `${adicionarDias(fim, 1)}T00:00:00`)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Erro ao buscar relatório:', error)
        setErro('Não foi possível carregar os dados do relatório.')
        setEntregas([])
      } else {
        setEntregas((data || []) as Entrega[])
      }

      setCarregando(false)
    }

    buscarRelatorio()
  }, [empresaId, periodo, dataInicial, dataFinal])

  function selecionarPeriodo(valor: string) {
    setPeriodo(valor)
    setDataInicial('')
    setDataFinal('')
  }

  const total = entregas.length

  const quantidadePorStatus = (status: string) =>
    entregas.filter((entrega) => entrega.status === status).length

  const indicadores = [
    { titulo: 'Total de entregas', valor: total },
    { titulo: 'Pendentes', valor: quantidadePorStatus('Pendente') },
    { titulo: 'Em separação', valor: quantidadePorStatus('Em separação') },
    { titulo: 'Em rota', valor: quantidadePorStatus('Em rota') },
    { titulo: 'Entregues', valor: quantidadePorStatus('Entregue') },
    { titulo: 'Não entregues', valor: quantidadePorStatus('Não entregue') },
    { titulo: 'Canceladas', valor: quantidadePorStatus('Cancelado') },
  ]

  const entregasSemResponsavel = entregas.filter(
    (entrega) => !entrega.entregador?.trim()
  ).length

  const desempenhoEntregadores = Object.values(
    entregas.reduce<
      Record<
        string,
        {
          nome: string
          total: number
          entregues: number
          naoEntregues: number
          canceladas: number
          emAndamento: number
        }
      >
    >((acumulado, entrega) => {
      const nome = entrega.entregador?.trim()

      if (!nome) return acumulado

      if (!acumulado[nome]) {
        acumulado[nome] = {
          nome,
          total: 0,
          entregues: 0,
          naoEntregues: 0,
          canceladas: 0,
          emAndamento: 0,
        }
      }

      const item = acumulado[nome]

      item.total++

      if (entrega.status === 'Entregue') item.entregues++
      else if (entrega.status === 'Não entregue') item.naoEntregues++
      else if (entrega.status === 'Cancelado') item.canceladas++
      else item.emAndamento++

      return acumulado
    }, {})
  ).sort((a, b) => b.entregues - a.entregues || b.total - a.total)

  const dadosGraficoStatus = [
    { titulo: 'Pendentes', valor: quantidadePorStatus('Pendente'), cor: '#64748B' },
    { titulo: 'Em separação', valor: quantidadePorStatus('Em separação'), cor: '#D97706' },
    { titulo: 'Em rota', valor: quantidadePorStatus('Em rota'), cor: '#2563EB' },
    { titulo: 'Entregues', valor: quantidadePorStatus('Entregue'), cor: '#16A34A' },
    { titulo: 'Não entregues', valor: quantidadePorStatus('Não entregue'), cor: '#DC2626' },
    { titulo: 'Canceladas', valor: quantidadePorStatus('Cancelado'), cor: '#9333EA' },
  ]

  const dadosGraficoEntregadores = desempenhoEntregadores.map((item) => ({
    nome: item.nome,
    total: item.total,
  }))


  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--foreground)]">
          Relatórios
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Acompanhe o desempenho e as entregas da sua empresa.
        </p>
      </div>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="mb-4 text-base font-semibold text-[var(--foreground)]">
          Período do relatório
        </h2>

        <div className="flex flex-wrap gap-2">
          {periodos.map((item) => (
            <button
              key={item.valor}
              onClick={() => selecionarPeriodo(item.valor)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${periodo === item.valor
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--background)]'
                }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
              Data inicial
            </label>
            <input
              type="date"
              value={dataInicial}
              max={dataFinal || undefined}
              onChange={(e) => {
                setDataInicial(e.target.value)
                setPeriodo('personalizado')
              }}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
              Data final
            </label>
            <input
              type="date"
              value={dataFinal}
              min={dataInicial || undefined}
              onChange={(e) => {
                setDataFinal(e.target.value)
                setPeriodo('personalizado')
              }}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--foreground)]"
            />
          </div>
        </div>

        <p className="mt-3 text-xs text-gray-500">
          Escolha um período rápido ou informe as datas desejadas.
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            Indicadores de entregas
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Resultados conforme o período selecionado.
          </p>
        </div>

        {carregando ? (
          <p className="text-sm text-gray-500">Carregando relatório...</p>
        ) : erro ? (
          <p className="text-sm text-red-500">{erro}</p>
        ) : periodo === 'personalizado' && (!dataInicial || !dataFinal) ? (
          <p className="text-sm text-gray-500">
            Informe as duas datas para consultar o relatório.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {indicadores.map((item) => (
              <div
                key={item.titulo}
                className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4"
              >
                <p className="text-xs text-gray-500">{item.titulo}</p>
                <p className="mt-2 text-2xl font-bold text-[var(--foreground)]">
                  {item.valor}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {!carregando &&
        !erro &&
        !(periodo === 'personalizado' && (!dataInicial || !dataFinal)) && (
          <GraficosRelatorios
            dadosStatus={dadosGraficoStatus}
            dadosEntregadores={dadosGraficoEntregadores}
            entregasSemResponsavel={entregasSemResponsavel}
          />
        )}

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[var(--foreground)]">
            Desempenho dos entregadores
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Resultado dos profissionais no período selecionado.
          </p>
        </div>

        {carregando ? (
          <p className="text-sm text-gray-500">Carregando desempenho...</p>
        ) : erro ? (
          <p className="text-sm text-red-500">{erro}</p>
        ) : (
          <>
            <div className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
              <p className="text-sm text-gray-500">
                Entregas sem entregador responsável
              </p>
              <p className="mt-1 text-2xl font-bold text-[var(--foreground)]">
                {entregasSemResponsavel}
              </p>
            </div>

            {desempenhoEntregadores.length === 0 ? (
              <p className="text-sm text-gray-500">
                Ainda não existem entregas vinculadas a entregadores neste período.
              </p>
            ) : (
              <div className="space-y-3">
                {desempenhoEntregadores.map((item, index) => (
                  <div
                    key={item.nome}
                    className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-[var(--foreground)]">
                        {index + 1}º — {item.nome}
                      </h3>
                      <span className="text-sm font-bold text-[var(--foreground)]">
                        {item.total} entregas
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div>
                        <p className="text-xs text-gray-500">Concluídas</p>
                        <p className="text-lg font-bold text-green-600">
                          {item.entregues}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Não entregues</p>
                        <p className="text-lg font-bold text-red-500">
                          {item.naoEntregues}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Canceladas</p>
                        <p className="text-lg font-bold text-gray-500">
                          {item.canceladas}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500">Em andamento</p>
                        <p className="text-lg font-bold text-blue-600">
                          {item.emAndamento}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </section>

    </div>
  )
}
