'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import toast, { Toaster } from 'react-hot-toast'
import { supabase } from '@/lib/supabase'

import CardsDashboard from '@/components/dashboard/CardsDashboard'
import FormEntrega from '@/components/dashboard/FormEntrega'
import ListaEntregas from '@/components/dashboard/ListaEntregas'
import ModalEditarEntrega from '@/components/dashboard/ModalEditarEntrega'
import ModalExcluirEntrega from '@/components/dashboard/ModalExcluirEntrega'

export default function Home() {
  const router = useRouter()

  const [usuario, setUsuario] = useState<any>(null)
  const [perfil, setPerfil] = useState<any>(null)
  const [nomeEmpresa, setNomeEmpresa] = useState('')

  const [cliente, setCliente] = useState('')
  const [telefone, setTelefone] = useState('')
  const [endereco, setEndereco] = useState('')
  const [codigoPedido, setCodigoPedido] = useState('')
  const [observacao, setObservacao] = useState('')
  const [arquivoVenda, setArquivoVenda] = useState<File | null>(null)

  const [entregas, setEntregas] = useState<any[]>([])
  const [pesquisa, setPesquisa] = useState('')

  const [modalNovaEntrega, setModalNovaEntrega] = useState(false)
  const [modalEditar, setModalEditar] = useState(false)
  const [modalExcluir, setModalExcluir] = useState(false)

  const [entregaSelecionada, setEntregaSelecionada] = useState<any>(null)

  const [novoCliente, setNovoCliente] = useState('')
  const [novoTelefone, setNovoTelefone] = useState('')
  const [novoEndereco, setNovoEndereco] = useState('')
  const [novoCodigoPedido, setNovoCodigoPedido] = useState('')
  const [novaObservacao, setNovaObservacao] = useState('')
  const [novoArquivoVenda, setNovoArquivoVenda] = useState<File | null>(null)

  // Busca o nome da empresa vinculada ao usuário
  async function buscarNomeEmpresa(empresaId: string | null) {
    if (!empresaId) {
      setNomeEmpresa('')
      return
    }

    const { data, error } = await supabase
      .from('empresas')
      .select('nome')
      .eq('id', empresaId)
      .single()

    if (error) {
      console.error('Erro ao buscar nome da empresa:', error)
      setNomeEmpresa('')
      return
    }

    setNomeEmpresa(data?.nome || '')
  }
  // Busca as entregas da empresa do usuário
  async function buscarEntregas() {
    const { data, error } = await supabase
      .from('entregas')
      .select('*')
      .order('id', { ascending: false })

    if (error) {
      console.error('Erro ao buscar entregas:', error)
      toast.error('Erro ao buscar entregas')
      return
    }

    setEntregas(data || [])
  }

  useEffect(() => {
    let ativo = true
    let timeoutId: ReturnType<typeof setTimeout> | undefined

    async function carregarDados(userId: string) {
      const { data } = await supabase
        .from('perfis')
        .select('*')
        .eq('id', userId)
        .single()

      if (!ativo) return

      setPerfil(data)
      await buscarNomeEmpresa(data?.empresa_id ?? null)

      await buscarEntregas()
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!ativo) return

      if (!session?.user) {
        setUsuario(null)
        setPerfil(null)
        setNomeEmpresa('')
        setEntregas([])
        router.push('/login')
        return
      }

      setUsuario(session.user)

      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
        if (timeoutId) clearTimeout(timeoutId)

        timeoutId = setTimeout(() => {
          if (!ativo) return
          void carregarDados(session.user.id)
        }, 0)
      }
    })

    return () => {
      ativo = false

      if (timeoutId) clearTimeout(timeoutId)

      subscription.unsubscribe()
    }
  }, [router])

  async function verificarUsuario() {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      router.push('/login')
      return
    }

    setUsuario(user)
    buscarEntregas()

    const { data } = await supabase
      .from('perfis')
      .select('*')
      .eq('id', user.id)
      .single()

    setPerfil(data)
    await buscarNomeEmpresa(data?.empresa_id ?? null)
  }

  async function logout() {
    await supabase.auth.signOut()

    setUsuario(null)
    setPerfil(null)
    setNomeEmpresa('')

    toast.success('Logout realizado!')

    router.push('/login')
  }


  async function cadastrarEntrega() {
    if (!perfil?.empresa_id) {
      toast.error('Não foi possível identificar a empresa do usuário.')
      return
    }

    if (!['master', 'vendedor'].includes(perfil.cargo)) {
      toast.error('Seu perfil não tem permissão para cadastrar entregas.')
      return
    }

    const nomeValido = /^[a-zA-ZÀ-ÿ\s'-]+$/.test(cliente.trim())
    const telefoneNumeros = telefone.replace(/\D/g, '')
    const codigoNumeros = codigoPedido.trim()

    if (!cliente.trim() || !nomeValido) {
      toast.error('Informe um nome válido, utilizando somente letras.')
      return
    }

    if (!/^\d{10,11}$/.test(telefoneNumeros)) {
      toast.error('Informe um telefone válido com DDD.')
      return
    }

    if (!endereco.trim()) {
      toast.error('Informe o endereço de entrega.')
      return
    }

    if (!/^\d+$/.test(codigoNumeros)) {
      toast.error('O número do pedido deve conter somente números.')
      return
    }

    if (!arquivoVenda) {
      toast.error('Anexe o arquivo da venda.')
      return
    }

    const tiposPermitidos = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ]

    if (!tiposPermitidos.includes(arquivoVenda.type)) {
      toast.error('Formato inválido. Envie PDF, JPG ou PNG.')
      return
    }

    if (arquivoVenda.size > 10 * 1024 * 1024) {
      toast.error('O arquivo deve ter no máximo 10 MB.')
      return
    }

    const caminhoArquivo =
      `${perfil.empresa_id}/${crypto.randomUUID()}-${arquivoVenda.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`

    const { data, error } = await supabase
      .from('entregas')
      .insert({
        empresa_id: perfil.empresa_id,
        cliente: cliente.trim(),
        telefone: telefoneNumeros,
        endereco: endereco.trim(),
        codigo_pedido: codigoNumeros,
        observacao: observacao.trim(),
        status: 'Pendente',
        arquivo_venda_path: caminhoArquivo,
        arquivo_venda_nome: arquivoVenda.name,
      })
      .select('id')
      .single()

    if (error) {
      console.error('Erro ao cadastrar entrega:', error)
      toast.error(`Erro ao cadastrar: ${error.message}`)
      return
    }

    const { error: erroUpload } = await supabase.storage
      .from('arquivos-vendas')
      .upload(caminhoArquivo, arquivoVenda, {
        contentType: arquivoVenda.type,
        upsert: false,
      })

    if (erroUpload) {
      console.error('Erro ao enviar arquivo:', erroUpload)

      const { error: erroLimpeza } = await supabase
        .from('entregas')
        .update({
          arquivo_venda_path: null,
          arquivo_venda_nome: null,
        })
        .eq('id', data.id)

      if (erroLimpeza) {
        console.error('Erro ao limpar referência:', erroLimpeza)
      }

      toast.error('Entrega cadastrada, mas houve erro ao enviar o arquivo.')
      return
    }

    toast.success('Entrega e arquivo cadastrados!')

    setCliente('')
    setTelefone('')
    setEndereco('')
    setCodigoPedido('')
    setObservacao('')
    setArquivoVenda(null)
    setModalNovaEntrega(false)

    await buscarEntregas()
  }

  // Permite que o entregador assuma uma entrega disponível
  async function pegarEntrega(id: number) {
    if (perfil?.cargo !== 'entregador') {
      toast.error('Somente entregadores podem assumir entregas.')
      return
    }

    const { error } = await supabase.rpc('pegar_entrega', {
      p_entrega_id: id,
    })

    if (error) {
      console.error('Erro ao assumir entrega:', error)
      toast.error(error.message || 'Não foi possível assumir a entrega.')
      return
    }

    toast.success('Entrega assumida com sucesso!')
    await buscarEntregas()
  }

  // Atualiza o status e registra a justificativa, quando informada
  async function atualizarStatus(
    id: number,
    status: string,
    justificativa: string = ''
  ) {
    const motivo = justificativa.trim()

    if (
      ['Não entregue', 'Cancelado'].includes(status) &&
      !motivo
    ) {
      toast.error('Informe a justificativa para esta situação')
      return
    }

    const { error } = await supabase
      .from('entregas')
      .update({
        status,
        justificativa_status: motivo || null,
      })
      .eq('id', id)

    if (error) {
      console.error('Erro ao atualizar status:', error)
      toast.error(error.message || 'Erro ao atualizar status')
      return
    }

    toast.success('Status atualizado com sucesso!')

    await buscarEntregas()
  }


  async function editarEntrega() {
    if (!entregaSelecionada) return

    const nomeValido = /^[a-zA-ZÀ-ÿ\s'-]+$/.test(novoCliente.trim())
    const telefoneNumeros = novoTelefone.replace(/\D/g, '')
    const codigoNumeros = novoCodigoPedido.trim()

    if (!nomeValido || !novoCliente.trim()) {
      toast.error('Informe um nome válido.')
      return
    }

    if (!/^\d{10,11}$/.test(telefoneNumeros)) {
      toast.error('Informe um WhatsApp válido com DDD.')
      return
    }

    if (!novoEndereco.trim()) {
      toast.error('Informe o endereço de entrega.')
      return
    }

    if (!/^\d+$/.test(codigoNumeros)) {
      toast.error('O número do pedido deve conter somente números.')
      return
    }

    if (!entregaSelecionada.arquivo_venda_path && !novoArquivoVenda) {
      toast.error('Anexe o arquivo da venda.')
      return
    }

    const tiposPermitidos = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ]

    if (novoArquivoVenda) {
      if (!tiposPermitidos.includes(novoArquivoVenda.type)) {
        toast.error('Formato inválido. Envie PDF, JPG ou PNG.')
        return
      }

      if (novoArquivoVenda.size > 10 * 1024 * 1024) {
        toast.error('O arquivo deve ter no máximo 10 MB.')
        return
      }
    }

    let caminhoArquivo = entregaSelecionada.arquivo_venda_path
    let nomeArquivo = entregaSelecionada.arquivo_venda_nome

    // Envia um novo arquivo somente se foi selecionado
    if (novoArquivoVenda) {
      caminhoArquivo =
        `${perfil.empresa_id}/${crypto.randomUUID()}-${novoArquivoVenda.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`

      const { error: erroUpload } = await supabase.storage
        .from('arquivos-vendas')
        .upload(caminhoArquivo, novoArquivoVenda, {
          contentType: novoArquivoVenda.type,
          upsert: false,
        })

      if (erroUpload) {
        console.error('Erro ao enviar arquivo:', erroUpload)
        toast.error('Não foi possível enviar o novo arquivo.')
        return
      }

      nomeArquivo = novoArquivoVenda.name
    }

    const { error } = await supabase
      .from('entregas')
      .update({
        cliente: novoCliente.trim(),
        telefone: telefoneNumeros,
        endereco: novoEndereco.trim(),
        codigo_pedido: codigoNumeros,
        observacao: novaObservacao.trim(),
        arquivo_venda_path: caminhoArquivo,
        arquivo_venda_nome: nomeArquivo,
      })
      .eq('id', entregaSelecionada.id)

    if (error) {
      console.error('Erro ao editar entrega:', error)

      // Remove o novo arquivo se a atualização do banco falhar
      if (novoArquivoVenda && caminhoArquivo) {
        const { error: erroLimpeza } = await supabase.storage
          .from('arquivos-vendas')
          .remove([caminhoArquivo])

        if (erroLimpeza) {
          console.error('Erro ao remover novo arquivo:', erroLimpeza)
        }
      }

      toast.error('Erro ao editar entrega.')
      return
    }

    toast.success('Entrega atualizada!')

    setModalEditar(false)
    setEntregaSelecionada(null)
    setNovoArquivoVenda(null)

    await buscarEntregas()
  }

  async function excluirEntrega() {
    if (!entregaSelecionada) return

    const { error } = await supabase
      .from('entregas')
      .delete()
      .eq('id', entregaSelecionada.id)

    if (error) {
      toast.error('Erro ao excluir entrega')
      return
    }

    toast.success('Entrega excluída!')

    setModalExcluir(false)
    setEntregaSelecionada(null)

    buscarEntregas()
  }

  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <Toaster position="top-right" />

      <div className="mx-auto max-w-7xl p-4 md:p-8">

        {/* CABEÇALHO DO DASHBOARD */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-lg sm:p-4 md:flex-row md:items-center md:justify-between md:gap-5 md:p-6">

          {/* IDENTIFICAÇÃO DA EMPRESA */}
          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-semibold tracking-wider text-blue-400 sm:text-xs">
              PAINEL DE CONTROLE
            </p>

            <h1 className="break-words text-lg font-bold leading-tight text-[var(--foreground)] sm:text-xl md:text-3xl">
              {nomeEmpresa || '4RP Entregas'}
            </h1>

            <p className="mt-1 text-xs text-zinc-400 sm:text-sm">
              Gerenciamento e acompanhamento de entregas
            </p>
          </div>

          {/* USUÁRIO E AÇÃO */}
          <div className="flex min-w-0 items-center justify-between gap-2 sm:gap-3 md:justify-end">

            <div className="min-w-0 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2">
              <p className="text-[10px] text-zinc-400 sm:text-xs">
                Usuário conectado
              </p>

              <p className="truncate text-xs font-bold text-white sm:text-sm">
                {perfil?.nome || 'Usuário'}
              </p>

              <p className="text-[10px] capitalize text-blue-400 sm:text-xs">
                {perfil?.cargo}
              </p>
            </div>

            {perfil?.cargo !== 'entregador' && (
              <button
                onClick={() => setModalNovaEntrega(true)}
                className="shrink-0 rounded-lg bg-green-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-green-700 sm:px-4 sm:text-sm md:px-5 md:py-3"
              >
                + Nova entrega
              </button>
            )}

          </div>
        </div>


        {/* INDICADORES */}
        <CardsDashboard entregas={entregas} />

        {/* LISTA DE ENTREGAS */}
        <ListaEntregas
          entregas={entregas}
          pesquisa={pesquisa}
          setPesquisa={setPesquisa}
          perfil={perfil}
          atualizarStatus={atualizarStatus}
          pegarEntrega={pegarEntrega}
          editarEntrega={(entrega) => {
            setEntregaSelecionada(entrega)
            setNovoCliente(entrega.cliente || '')
            setNovoTelefone(entrega.telefone || '')
            setNovoEndereco(entrega.endereco || '')
            setNovoCodigoPedido(entrega.codigo_pedido || '')
            setNovaObservacao(entrega.observacao || '')
            setNovoArquivoVenda(null)
            setModalEditar(true)
          }}
          excluirEntrega={(entrega) => {
            setEntregaSelecionada(entrega)
            setModalExcluir(true)
          }}
        />

      </div>

      {/* MODAL DE NOVA ENTREGA */}
      {
        modalNovaEntrega && perfil?.cargo !== 'entregador' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setModalNovaEntrega(false)}
          >
            <div
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setModalNovaEntrega(false)}
                className="absolute right-4 top-4 z-10 rounded-lg bg-zinc-700 px-3 py-2 text-sm font-bold text-white hover:bg-zinc-600"
              >
                ✕ Fechar
              </button>

              <FormEntrega
                cliente={cliente}
                telefone={telefone}
                endereco={endereco}
                codigoPedido={codigoPedido}
                observacao={observacao}
                arquivoVenda={arquivoVenda}
                setCliente={setCliente}
                setTelefone={setTelefone}
                setEndereco={setEndereco}
                setCodigoPedido={setCodigoPedido}
                setObservacao={setObservacao}
                setArquivoVenda={setArquivoVenda}
                cadastrarEntrega={cadastrarEntrega}
              />
            </div>
          </div>
        )
      }

      {/* MODAL DE EXCLUSÃO */}
      <ModalExcluirEntrega
        modalExcluir={modalExcluir}
        setModalExcluir={setModalExcluir}
        setEntregaSelecionada={setEntregaSelecionada}
        excluirEntrega={excluirEntrega}
      />

      {/* MODAL DE EDIÇÃO */}
      <ModalEditarEntrega
        modalEditar={modalEditar}
        entregaSelecionada={entregaSelecionada}
        novoCliente={novoCliente}
        novoTelefone={novoTelefone}
        novoEndereco={novoEndereco}
        novoCodigoPedido={novoCodigoPedido}
        novaObservacao={novaObservacao}
        novoArquivoVenda={novoArquivoVenda}
        setNovoCliente={setNovoCliente}
        setNovoTelefone={setNovoTelefone}
        setNovoEndereco={setNovoEndereco}
        setNovoCodigoPedido={setNovoCodigoPedido}
        setNovaObservacao={setNovaObservacao}
        setNovoArquivoVenda={setNovoArquivoVenda}
        setModalEditar={setModalEditar}
        setEntregaSelecionada={setEntregaSelecionada}
        editarEntrega={editarEntrega}
      />
    </main >
  )
}