
type DadosStatus = {
  titulo: string
  valor: number
  cor: string
}

type DadosEntregador = {
  nome: string
  total: number
}

type GraficosRelatoriosProps = {
  dadosStatus: DadosStatus[]
  dadosEntregadores: DadosEntregador[]
  entregasSemResponsavel: number
}

export default function GraficosRelatorios({
  dadosStatus,
  dadosEntregadores,
  entregasSemResponsavel,
}: GraficosRelatoriosProps) {
  const totalStatus = dadosStatus.reduce(
    (soma, item) => soma + item.valor,
    0
  )

  // Inclui entregas sem entregador responsável
  const dadosPizza = [
    ...dadosEntregadores,
    ...(entregasSemResponsavel > 0
      ? [{ nome: 'Sem responsável', total: entregasSemResponsavel }]
      : []),
  ]

  const totalEntregadores = dadosPizza.reduce(
    (soma, item) => soma + item.total,
    0
  )

  let acumulado = 0

  const fatias = dadosPizza.map((item) => {
    const inicio = acumulado

    acumulado += totalEntregadores
      ? (item.total / totalEntregadores) * 100
      : 0

    return {
      ...item,
      inicio,
      fim: acumulado,
      percentual: totalEntregadores
        ? (item.total / totalEntregadores) * 100
        : 0,
    }
  })

  const cores = [
    '#2563EB',
    '#16A34A',
    '#D97706',
    '#9333EA',
    '#0891B2',
    '#DC2626',
    '#64748B',
  ]

  const pizza = fatias
    .map(
      (item, index) =>
        `${cores[index % cores.length]} ${item.inicio}% ${item.fim}%`
    )
    .join(', ')

  const maiorValor = Math.max(
    ...dadosStatus.map((item) => item.valor),
    1
  )

  return (
    <div className="grid gap-5 lg:grid-cols-2">

      {/* GRÁFICO DE BARRAS */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-semibold text-[var(--foreground)]">
          Entregas por status
        </h2>

        <p className="mb-6 mt-1 text-xs text-gray-500">
          Distribuição das entregas no período selecionado.
        </p>

        <div className="space-y-5">
          {dadosStatus.map((item) => (
            <div key={item.titulo}>
              <div className="mb-2 flex justify-between text-sm">
                <span className="text-[var(--foreground)]">
                  {item.titulo}
                </span>

                <strong className="text-[var(--foreground)]">
                  {item.valor}
                </strong>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-[var(--background)]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(item.valor / maiorValor) * 100}%`,
                    backgroundColor: item.cor,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 border-t border-[var(--border)] pt-4">
          <p className="text-sm text-gray-500">
            Total de entregas
          </p>

          <p className="text-2xl font-bold text-[var(--foreground)]">
            {totalStatus}
          </p>
        </div>
      </section>

      {/* GRÁFICO DE PIZZA */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-semibold text-[var(--foreground)]">
          Entregas por profissional
        </h2>

        <p className="mb-6 mt-1 text-xs text-gray-500">
          Participação de cada entregador no período.
        </p>

        {totalEntregadores === 0 ? (
          <p className="py-12 text-center text-sm text-gray-500">
            Nenhuma entrega registrada neste período.
          </p>
        ) : (
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
            <div
              className="relative h-48 w-48 shrink-0 rounded-full"
              style={{
                background: `conic-gradient(${pizza})`,
              }}
            >
              <div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-[var(--surface)]">
                <strong className="text-3xl text-[var(--foreground)]">
                  {totalEntregadores}
                </strong>

                <span className="text-xs text-gray-500">
                  Entregas
                </span>
              </div>
            </div>

            <div className="w-full space-y-3">
              {fatias.map((item, index) => (
                <div
                  key={item.nome}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{
                        backgroundColor: cores[index % cores.length],
                      }}
                    />

                    <span className="truncate text-sm text-[var(--foreground)]">
                      {item.nome}
                    </span>
                  </div>

                  <div className="text-right">
                    <strong className="text-sm text-[var(--foreground)]">
                      {item.total}
                    </strong>

                    <p className="text-xs text-gray-500">
                      {item.percentual.toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
