
type Props = {
  modalEditar: boolean
  entregaSelecionada: any

  novoCliente: string
  novoTelefone: string
  novoEndereco: string
  novoCodigoPedido: string
  novaObservacao: string
  novoArquivoVenda: File | null

  setNovoCliente: (value: string) => void
  setNovoTelefone: (value: string) => void
  setNovoEndereco: (value: string) => void
  setNovoCodigoPedido: (value: string) => void
  setNovaObservacao: (value: string) => void
  setNovoArquivoVenda: (file: File | null) => void

  setModalEditar: (value: boolean) => void
  setEntregaSelecionada: (value: any) => void

  editarEntrega: () => void
}

export default function ModalEditarEntrega({
  modalEditar,
  entregaSelecionada,
  novoCliente,
  novoTelefone,
  novoEndereco,
  novoCodigoPedido,
  novaObservacao,
  novoArquivoVenda,
  setNovoCliente,
  setNovoTelefone,
  setNovoEndereco,
  setNovoCodigoPedido,
  setNovaObservacao,
  setNovoArquivoVenda,
  setModalEditar,
  setEntregaSelecionada,
  editarEntrega,
}: Props) {
  if (!modalEditar) return null

  const estiloInput =
    "w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"

  const estiloLabel =
    "mb-2 block text-sm font-semibold text-zinc-200"

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={() => {
        setModalEditar(false)
        setEntregaSelecionada(null)
        setNovoArquivoVenda(null)
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-800 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white">
            Editar entrega
          </h2>

          <p className="mt-1 text-sm text-zinc-400">
            Atualize os dados da entrega.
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
              value={novoCliente}
              onChange={(e) =>
                setNovoCliente(
                  e.target.value.replace(/[^a-zA-ZÀ-ÿ\s'-]/g, '')
                )
              }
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
              placeholder="Digite o WhatsApp"
              value={novoTelefone}
              onChange={(e) =>
                setNovoTelefone(
                  e.target.value.replace(/\D/g, '').slice(0, 11)
                )
              }
              className={estiloInput}
            />
          </div>

          <div>
            <label className={estiloLabel}>
              Endereço de entrega *
            </label>

            <input
              type="text"
              placeholder="Digite o endereço completo"
              value={novoEndereco}
              onChange={(e) =>
                setNovoEndereco(
                  e.target.value.replace(/[^a-zA-ZÀ-ÿ0-9\s.,º°/-]/g, '')
                )
              }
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
              value={novoCodigoPedido}
              onChange={(e) =>
                setNovoCodigoPedido(
                  e.target.value.replace(/\D/g, '')
                )
              }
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
              value={novaObservacao}
              onChange={(e) =>
                setNovaObservacao(e.target.value)
              }
              className={estiloInput}
            />
          </div>

          <div className="rounded-xl border border-dashed border-zinc-600 bg-zinc-900/50 p-4">
            <label className={estiloLabel}>
              Arquivo da venda *
            </label>

            {entregaSelecionada?.arquivo_venda_nome && (
              <p className="mb-3 break-all text-sm text-green-400">
                Arquivo atual: {entregaSelecionada.arquivo_venda_nome}
              </p>
            )}

            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={(e) =>
                setNovoArquivoVenda(e.target.files?.[0] ?? null)
              }
              className="w-full text-sm text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:font-medium file:text-white hover:file:bg-blue-500"
            />

            <p className="mt-2 text-xs text-zinc-400">
              PDF, JPG ou PNG. Máximo de 10 MB.
            </p>

            {novoArquivoVenda && (
              <p className="mt-2 break-all text-sm text-green-400">
                Novo arquivo: {novoArquivoVenda.name}
              </p>
            )}

            {!entregaSelecionada?.arquivo_venda_path && (
              <p className="mt-2 text-xs text-yellow-400">
                É obrigatório anexar um arquivo.
              </p>
            )}
          </div>
        </div>

        <div className="mt-7 flex justify-end gap-3">
          <button
            onClick={() => {
              setModalEditar(false)
              setEntregaSelecionada(null)
              setNovoArquivoVenda(null)
            }}
            className="rounded-xl bg-zinc-700 px-5 py-3 font-bold text-white transition hover:bg-zinc-600"
          >
            Cancelar
          </button>

          <button
            onClick={editarEntrega}
            className="rounded-xl bg-yellow-600 px-5 py-3 font-bold text-white transition hover:bg-yellow-500"
          >
            Salvar alterações
          </button>
        </div>
      </div>
    </div>
  )
}
