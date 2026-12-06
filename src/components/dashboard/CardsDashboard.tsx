
type Props = {
  entregas: any[]
}

export default function CardsDashboard({ entregas }: Props) {
  const cards = [
    {
      titulo: 'Total',
      valor: entregas.length,
      cor: 'text-zinc-300',
      borda: 'border-zinc-700',
    },
    {
      titulo: 'Pendentes',
      valor: entregas.filter(e => e.status === 'Pendente').length,
      cor: 'text-yellow-400',
      borda: 'border-yellow-600/30',
    },
    {
      titulo: 'Em rota',
      valor: entregas.filter(e => e.status === 'Em rota').length,
      cor: 'text-blue-400',
      borda: 'border-blue-600/30',
    },
    {
      titulo: 'Entregues',
      valor: entregas.filter(e => e.status === 'Entregue').length,
      cor: 'text-green-400',
      borda: 'border-green-600/30',
    },
    {
      titulo: 'Não entregues',
      valor: entregas.filter(e => e.status === 'Não entregue').length,
      cor: 'text-red-400',
      borda: 'border-red-600/30',
    },
  ]

  return (
    <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
      {cards.map(card => (
        <div
          key={card.titulo}
          className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border ${card.borda} bg-zinc-800 px-3 py-3 shadow-sm sm:px-4`}
        >
          <p className={`min-w-0 text-xs font-semibold sm:text-sm ${card.cor}`}>
            {card.titulo}
          </p>

          <span className="shrink-0 text-xl font-bold text-white sm:text-2xl">
            {card.valor}
          </span>
        </div>
      ))}
    </div>
  )
}
