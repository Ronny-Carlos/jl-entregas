
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import toast, { Toaster } from 'react-hot-toast'

type Empresa = {
  id: string
  nome: string
  ativo: boolean
  created_at: string
}

export default function AdminPage() {
  const router = useRouter()

  const [carregando, setCarregando] = useState(true)
  const [autorizado, setAutorizado] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [alterandoStatus, setAlterandoStatus] = useState(false)

  const [empresas, setEmpresas] = useState<Empresa[]>([])

  const [nomeEmpresa, setNomeEmpresa] = useState('')
  const [nomeMaster, setNomeMaster] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')

  const [empresaSelecionada, setEmpresaSelecionada] =
    useState<Empresa | null>(null)

  useEffect(() => {
    async function verificarAcesso() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace('/login')
        return
      }

      const { data, error } = await supabase.rpc(
        'eh_admin_plataforma'
      )

      if (error || data !== true) {
        toast.error('Você não tem acesso ao painel administrativo.')
        router.replace('/dashboard')
        return
      }

      setAutorizado(true)

      await buscarEmpresas()

      setCarregando(false)
    }

    verificarAcesso()
  }, [router])

  async function buscarEmpresas() {
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      toast.error('Sessão expirada. Faça login novamente.')
      router.replace('/login')
      return
    }

    const response = await fetch('/api/admin/empresas', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    })

    const resultado = await response.json()

    if (!response.ok) {
      toast.error(resultado.error || 'Erro ao carregar empresas.')
      return
    }

    setEmpresas(resultado.empresas || [])
  }

  async function cadastrarEmpresa() {
    if (!nomeEmpresa.trim() || !nomeMaster.trim() || !email.trim() || !senha) {
      toast.error('Preencha todos os campos.')
      return
    }

    if (senha.length < 6) {
      toast.error('A senha deve ter pelo menos 6 caracteres.')
      return
    }

    setSalvando(true)

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        toast.error('Sessão expirada. Faça login novamente.')
        router.replace('/login')
        return
      }

      const response = await fetch('/api/admin/empresas', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          nomeEmpresa,
          nomeMaster,
          email,
          senha,
        }),
      })

      const resultado = await response.json()

      if (!response.ok) {
        toast.error(resultado.error || 'Erro ao cadastrar empresa.')
        return
      }

      toast.success('Empresa e usuário master cadastrados!')

      setNomeEmpresa('')
      setNomeMaster('')
      setEmail('')
      setSenha('')

      await buscarEmpresas()
    } catch (error) {
      console.error('Erro ao cadastrar empresa:', error)
      toast.error('Não foi possível concluir o cadastro.')
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarAlteracaoStatus() {
    if (!empresaSelecionada || alterandoStatus) return

    setAlterandoStatus(true)

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!session) {
        toast.error('Sessão expirada. Faça login novamente.')
        router.replace('/login')
        return
      }

      const novoStatus = !empresaSelecionada.ativo

      const response = await fetch('/api/admin/empresas', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          empresaId: empresaSelecionada.id,
          ativo: novoStatus,
        }),
      })

      const resultado = await response.json()

      if (!response.ok) {
        toast.error(resultado.error || 'Não foi possível alterar o status.')
        return
      }

      toast.success(resultado.message)

      setEmpresaSelecionada(null)

      await buscarEmpresas()
    } catch (error) {
      console.error('Erro ao alterar status:', error)
      toast.error('Não foi possível alterar o status da empresa.')
    } finally {
      setAlterandoStatus(false)
    }
  }

  async function sair() {
    await supabase.auth.signOut()
    router.replace('/login')
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-900 text-white">
        <p className="text-xl">Verificando acesso...</p>
      </main>
    )
  }

  if (!autorizado) return null

  return (
    <main className="min-h-screen bg-zinc-900 p-8 text-white">
      <Toaster position="top-right" />

      <div className="mx-auto max-w-6xl">

        <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">
              Administração da plataforma
            </h1>

            <p className="mt-2 text-zinc-400">
              Gerenciamento geral do 4RP Entregas
            </p>
          </div>

          <button
            onClick={sair}
            className="rounded-lg bg-red-600 px-5 py-3 font-bold hover:bg-red-700"
          >
            Sair
          </button>
        </header>

        <section className="mb-8 grid gap-4 md:grid-cols-3">

          <div className="rounded-xl bg-zinc-800 p-6">
            <p className="text-sm text-zinc-400">
              Total de empresas
            </p>

            <h2 className="mt-2 text-3xl font-bold">
              {empresas.length}
            </h2>
          </div>

          <div className="rounded-xl bg-zinc-800 p-6">
            <p className="text-sm text-zinc-400">
              Empresas ativas
            </p>

            <h2 className="mt-2 text-3xl font-bold text-green-500">
              {empresas.filter((empresa) => empresa.ativo).length}
            </h2>
          </div>

          <div className="rounded-xl bg-zinc-800 p-6">
            <p className="text-sm text-zinc-400">
              Empresas inativas
            </p>

            <h2 className="mt-2 text-3xl font-bold text-red-500">
              {empresas.filter((empresa) => !empresa.ativo).length}
            </h2>
          </div>

        </section>

        <section className="mb-8 rounded-2xl bg-zinc-800 p-6">

          <h2 className="mb-6 text-2xl font-bold">
            Cadastrar nova empresa
          </h2>

          <div className="grid gap-4 md:grid-cols-2">

            <input
              className="rounded-lg border border-zinc-700 bg-zinc-900 p-3"
              placeholder="Nome da empresa"
              value={nomeEmpresa}
              onChange={(e) => setNomeEmpresa(e.target.value)}
            />

            <input
              className="rounded-lg border border-zinc-700 bg-zinc-900 p-3"
              placeholder="Nome do usuário master"
              value={nomeMaster}
              onChange={(e) => setNomeMaster(e.target.value)}
            />

            <input
              type="email"
              className="rounded-lg border border-zinc-700 bg-zinc-900 p-3"
              placeholder="E-mail de acesso"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="password"
              className="rounded-lg border border-zinc-700 bg-zinc-900 p-3"
              placeholder="Senha inicial"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />

          </div>

          <button
            onClick={cadastrarEmpresa}
            disabled={salvando}
            className="mt-6 rounded-lg bg-green-600 px-6 py-3 font-bold hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {salvando ? 'Cadastrando...' : 'Cadastrar empresa'}
          </button>

        </section>

        <section className="rounded-2xl bg-zinc-800 p-6">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">
              Empresas cadastradas
            </h2>

            <button
              onClick={buscarEmpresas}
              className="rounded-lg bg-zinc-700 px-4 py-2 font-bold hover:bg-zinc-600"
            >
              Atualizar lista
            </button>
          </div>

          <div className="flex flex-col gap-3">

            {empresas.length === 0 ? (
              <p className="py-6 text-center text-zinc-400">
                Nenhuma empresa encontrada.
              </p>
            ) : (
              empresas.map((empresa) => (
                <div
                  key={empresa.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-700 bg-zinc-900 p-4 md:flex-row md:items-center"
                >
                  <div>
                    <p className="text-lg font-bold">
                      {empresa.nome}
                    </p>

                    <p className="mt-1 text-xs text-zinc-500">
                      ID: {empresa.id}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">

                    <span
                      className={`w-fit rounded-full px-4 py-2 text-xs font-bold ${
                        empresa.ativo
                          ? 'bg-green-600'
                          : 'bg-red-600'
                      }`}
                    >
                      {empresa.ativo ? 'ATIVA' : 'INATIVA'}
                    </span>

                    <button
                      onClick={() => setEmpresaSelecionada(empresa)}
                      className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                        empresa.ativo
                          ? 'bg-red-600 hover:bg-red-700'
                          : 'bg-green-600 hover:bg-green-700'
                      }`}
                    >
                      {empresa.ativo ? 'Desativar' : 'Ativar'}
                    </button>

                  </div>
                </div>
              ))
            )}

          </div>

        </section>

      </div>

      {empresaSelecionada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

          <div className="w-full max-w-md rounded-2xl border border-zinc-700 bg-zinc-800 p-6 shadow-2xl">

            <h2 className="text-xl font-bold">
              Confirmar alteração
            </h2>

            <p className="mt-4 text-zinc-300">
              Você está prestes a{' '}
              <span className={`font-bold ${
                empresaSelecionada.ativo
                  ? 'text-red-400'
                  : 'text-green-400'
              }`}>
                {empresaSelecionada.ativo ? 'DESATIVAR' : 'ATIVAR'}
              </span>{' '}
              a empresa:
            </p>

            <p className="mt-2 rounded-lg bg-zinc-900 p-3 font-bold">
              {empresaSelecionada.nome}
            </p>

            <p className="mt-4 text-sm text-zinc-400">
              {empresaSelecionada.ativo
                ? 'Os usuários desta empresa poderão perder o acesso ao sistema após a implementação do bloqueio de empresas inativas.'
                : 'A empresa voltará a ficar ativa e poderá utilizar o sistema.'}
            </p>

            <div className="mt-6 flex justify-end gap-3">

              <button
                onClick={() => setEmpresaSelecionada(null)}
                disabled={alterandoStatus}
                className="rounded-lg bg-zinc-700 px-5 py-3 font-bold hover:bg-zinc-600 disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                onClick={confirmarAlteracaoStatus}
                disabled={alterandoStatus}
                className={`rounded-lg px-5 py-3 font-bold disabled:cursor-not-allowed disabled:opacity-50 ${
                  empresaSelecionada.ativo
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {alterandoStatus
                  ? 'Processando...'
                  : 'Confirmar'}
              </button>

            </div>

          </div>

        </div>
      )}

    </main>
  )
}
