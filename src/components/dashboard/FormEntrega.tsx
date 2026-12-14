
type Props = {
  cliente: string
  telefone: string
  endereco: string
  codigoPedido: string
  observacao: string
  arquivoVenda: File | null

  setCliente: (value: string) => void
  setTelefone: (value: string) => void
  setEndereco: (value: string) => void
  setCodigoPedido: (value: string) => void
  setObservacao: (value: string) => void
  setArquivoVenda: (file: File | null) => void

  cadastrarEntrega: () => void
}

export default function FormEntrega({
  cliente,
  telefone,
  endereco,
  codigoPedido,
  observacao,
  arquivoVenda,
  setCliente,
  setTelefone,
  setEndereco,
  setCodigoPedido,
  setObservacao,
  setArquivoVenda,
  cadastrarEntrega,
}: Props) {

  const estiloInput =
    "w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"

  const estiloLabel =
    "mb-2 block text-sm font-semibold text-zinc-200"

  function formatarTelefone(valor: string) {
    const numeros = valor.replace(/\D/g, '').slice(0, 11)

    if (!numeros) return ''

    if (numeros.length <= 2) {
      return `(${numeros}`
    }

    const ddd = numeros.slice(0, 2)
    const numero = numeros.slice(2)

    if (numero.length <= 8) {
      return `(${ddd}) ${numero.slice(0, 4)}${numero.length > 4 ? '-' + numero.slice(4) : ''}`
    }

    return `(${ddd}) ${numero.slice(0, 5)}-${numero.slice(5)}`
  }

  function validarFormulario() {
    const telefoneLimpo = telefone.replace(/\D/g, '')

    if (!cliente.trim()) {
      alert('Informe o nome do cliente.')
      return
    }

    if (telefoneLimpo.length !== 10 && telefoneLimpo.length !== 11) {
      alert('Informe um telefone válido com DDD.')
      return
    }

    if (!endereco.trim()) {
      alert('Informe o endereço de entrega.')
      return
    }

    if (!codigoPedido.trim()) {
      alert('Informe o número do pedido.')
      return
    }

    if (!arquivoVenda) {
      alert('Anexe o arquivo da venda.')
      return
    }

    const tiposPermitidos = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ]

    if (!tiposPermitidos.includes(arquivoVenda.type)) {
      alert('Formato inválido. Envie PDF, JPG ou PNG.')
      return
    }

    if (arquivoVenda.size > 10 * 1024 * 1024) {
      alert('O arquivo deve ter no máximo 10 MB.')
      return
    }

    cadastrarEntrega()
  }

  return (
    <div className="rounded-2xl border border-zinc-700/70 bg-zinc-800 p-6 shadow-lg">

      <div className="mb-6">
        <h2 className="text-xl font-bold text-white">
          Nova entrega
        </h2>

        <p className="mt-1 text-sm text-zinc-400">
          Preencha todos os campos obrigatórios para cadastrar uma entrega.
        </p>
      </div>

      <div className="flex flex-col gap-5">

        <div>
          <label className={estiloLabel}>
            Nome do cliente *
          </label>

          <input
            type="text"
            placeholder="Digite o nome do cliente"
            value={cliente}
            onChange={(e) => {
              const valor = e.target.value.replace(
                /[^a-zA-ZÀ-ÿ\s'-]/g,
                ''
              )
              setCliente(valor)
            }}
            className={estiloInput}
          />
        </div>

        <div>
          <label className={estiloLabel}>
            Telefone / WhatsApp *
          </label>

          <input
            type="tel"
            inputMode="numeric"
            placeholder="(98) 99999-9999"
            value={formatarTelefone(telefone)}
            onChange={(e) => {
              setTelefone(
                e.target.value.replace(/\D/g, '').slice(0, 11)
              )
            }}
            className={estiloInput}
          />

          <p className="mt-1 text-xs text-zinc-400">
            Informe o DDD e os 9 dígitos do celular.
          </p>
        </div>

        <div>
          <label className={estiloLabel}>
            Endereço de entrega *
          </label>

          <input
            type="text"
            placeholder="Digite o endereço completo"
            value={endereco}
            onChange={(e) => {
              const valor = e.target.value.replace(
                /[^a-zA-ZÀ-ÿ0-9\s.,º°/-]/g,
                ''
              )
              setEndereco(valor)
            }}
            className={estiloInput}
          />
        </div>

        <div>
          <label className={estiloLabel}>
            Número do pedido *
          </label>

          <input
            type="text"
            inputMode="numeric"
            placeholder="Digite o número do pedido"
            value={codigoPedido}
            onChange={(e) => {
              setCodigoPedido(
                e.target.value.replace(/\D/g, '')
              )
            }}
            className={estiloInput}
          />
        </div>

        <div>
          <label className={estiloLabel}>
            Observação (opcional)
          </label>

          <input
            type="text"
            placeholder="Informações adicionais"
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            className={estiloInput}
          />
        </div>

        <div className="rounded-xl border border-dashed border-zinc-600 bg-zinc-900/50 p-4">

          <label className={estiloLabel}>
            Arquivo da venda *
          </label>

          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={(e) =>
              setArquivoVenda(e.target.files?.[0] ?? null)
            }
            className="w-full text-sm text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:font-medium file:text-white hover:file:bg-blue-500"
          />

          <p className="mt-2 text-xs text-zinc-400">
            Formatos permitidos: PDF, JPG e PNG. Tamanho máximo: 10 MB.
          </p>

          {arquivoVenda && (
            <p className="mt-2 break-all text-sm text-green-400">
              Arquivo selecionado: {arquivoVenda.name}
            </p>
          )}

        </div>

        <button
          onClick={validarFormulario}
          className="mt-2 w-full rounded-xl bg-green-600 px-4 py-3.5 font-semibold text-white shadow-lg shadow-green-900/20 transition duration-200 hover:bg-green-500 active:scale-[0.98]"
        >
          Cadastrar entrega
        </button>

      </div>
    </div>
  )
}
