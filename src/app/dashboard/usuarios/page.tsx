
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import toast, { Toaster } from 'react-hot-toast'

type Cargo = 'master' | 'vendedor' | 'entregador'

type Usuario = {
  id: string
  nome: string
  email: string
  cargo: Cargo
  ativo: boolean
}

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [carregando, setCarregando] = useState(true)
  const [salvandoStatus, setSalvandoStatus] = useState(false)

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [cargo, setCargo] = useState<Cargo>('vendedor')
  const [pesquisa, setPesquisa] = useState('')
  const [usuarioPendente, setUsuarioPendente] = useState<Usuario | null>(null)

  useEffect(() => {
    iniciar()
  }, [])

  async function iniciar() {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      window.location.href = '/login'
      return
    }

    const { data: perfil } = await supabase
      .from('perfis')
      .select('cargo')
      .eq('id', user.id)
      .single()

    if (!perfil || perfil.cargo !== 'master') {
      toast.error('Sem permissão.')
      window.location.href = '/dashboard'
      return
    }

    await buscarUsuarios()
    setCarregando(false)
  }

  async function buscarUsuarios() {
    const { data, error } = await supabase
      .from('perfis')
      .select('*')
      .order('nome')

    if (error) {
      toast.error(error.message)
      return
    }

    setUsuarios((data as Usuario[]) || [])
  }

  async function criarUsuario() {
    if (!nome.trim() || !email.trim() || !senha.trim()) {
      toast.error('Preencha todos os campos.')
      return
    }

    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      toast.error('Sua sessão expirou. Faça login novamente.')
      return
    }

    const response = await fetch('/api/criar-usuario', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        nome,
        email,
        senha,
        cargo,
      }),
    })

    const resultado = await response.json()

    if (!response.ok) {
      toast.error(resultado.error || 'Erro ao criar usuário.')
      return
    }

    toast.success('Usuário criado!')

    setNome('')
    setEmail('')
    setSenha('')
    setCargo('vendedor')

    await buscarUsuarios()
  }

  async function confirmarAlteracaoStatus() {
    if (!usuarioPendente || salvandoStatus) return

    setSalvandoStatus(true)

    const usuario = usuarioPendente

    const { error } = await supabase
      .from('perfis')
      .update({ ativo: !usuario.ativo })
      .eq('id', usuario.id)

    if (error) {
      toast.error(error.message)
      setSalvandoStatus(false)
      return
    }

    toast.success(
      usuario.ativo
        ? 'Usuário desativado!'
        : 'Usuário ativado!'
    )

    setUsuarioPendente(null)
    setSalvandoStatus(false)

    await buscarUsuarios()
  }

  const usuariosFiltrados = usuarios.filter((usuario) => {
    const texto = pesquisa.toLowerCase()

    return (
      usuario.nome?.toLowerCase().includes(texto) ||
      usuario.email?.toLowerCase().includes(texto) ||
      usuario.cargo?.toLowerCase().includes(texto)
    )
  })

  const cardClass =
    'rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5'

  const inputClass =
    'w-full rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-[var(--foreground)] outline-none focus:border-blue-500'

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--background)] text-[var(--foreground)]">
        <h1 className="text-2xl font-bold">Carregando...</h1>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[var(--background)] p-4 text-[var(--foreground)] sm:p-8">
      <Toaster position="top-right" />

      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">
              Usuários
            </h1>

            <p className="mt-2 opacity-70">
              Painel administrativo
            </p>
          </div>

          <button
            onClick={() => (window.location.href = '/dashboard')}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-2 font-bold transition hover:opacity-80"
          >
            Voltar
          </button>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <div className={cardClass}>
            <p className="text-sm opacity-70">Total</p>
            <h2 className="mt-2 text-3xl font-bold">
              {usuarios.length}
            </h2>
          </div>

          <div className={cardClass}>
            <p className="text-sm opacity-70">Masters</p>
            <h2 className="mt-2 text-3xl font-bold">
              {usuarios.filter((u) => u.cargo === 'master').length}
            </h2>
          </div>

          <div className={cardClass}>
            <p className="text-sm opacity-70">Vendedores</p>
            <h2 className="mt-2 text-3xl font-bold">
              {usuarios.filter((u) => u.cargo === 'vendedor').length}
            </h2>
          </div>

          <div className={cardClass}>
            <p className="text-sm opacity-70">Entregadores</p>
            <h2 className="mt-2 text-3xl font-bold">
              {usuarios.filter((u) => u.cargo === 'entregador').length}
            </h2>
          </div>
        </div>

        <section className="mb-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <h2 className="mb-6 text-2xl font-bold">
            Criar usuário
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <input
              className={inputClass}
              placeholder="Nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />

            <input
              type="email"
              className={inputClass}
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="password"
              className={inputClass}
              placeholder="Senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />

            <select
              className={inputClass}
              value={cargo}
              onChange={(e) => setCargo(e.target.value as Cargo)}
            >
              <option value="vendedor">Vendedor</option>
              <option value="entregador">Entregador</option>
              <option value="master">Master</option>
            </select>
          </div>

          <button
            onClick={criarUsuario}
            className="mt-6 rounded-lg bg-green-600 px-6 py-3 font-bold text-white transition hover:bg-green-700"
          >
            Criar usuário
          </button>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <h2 className="mb-6 text-2xl font-bold">
            Usuários cadastrados
          </h2>

          <input
            className={`${inputClass} mb-6`}
            placeholder="Pesquisar usuário..."
            value={pesquisa}
            onChange={(e) => setPesquisa(e.target.value)}
          />

          <div className="flex flex-col gap-4">
            {usuariosFiltrados.map((usuario) => (
              <div
                key={usuario.id}
                className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 md:flex-row md:items-center"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-600 text-lg font-bold text-white">
                    {usuario.nome?.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <p className="text-lg font-bold">
                      {usuario.nome}
                    </p>

                    <p className="text-sm opacity-70">
                      {usuario.email || 'Sem e-mail'}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          usuario.cargo === 'master'
                            ? 'bg-red-600 text-white'
                            : usuario.cargo === 'vendedor'
                              ? 'bg-blue-600 text-white'
                              : 'bg-yellow-500 text-black'
                        }`}
                      >
                        {usuario.cargo.toUpperCase()}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold text-white ${
                          usuario.ativo ? 'bg-green-600' : 'bg-zinc-600'
                        }`}
                      >
                        {usuario.ativo ? 'ATIVO' : 'INATIVO'}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setUsuarioPendente(usuario)}
                  className={`rounded-lg px-5 py-2 font-bold text-white transition ${
                    usuario.ativo
                      ? 'bg-red-600 hover:bg-red-700'
                      : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {usuario.ativo ? 'Desativar' : 'Ativar'}
                </button>
              </div>
            ))}

            {usuariosFiltrados.length === 0 && (
              <p className="py-6 text-center opacity-70">
                Nenhum usuário encontrado.
              </p>
            )}
          </div>
        </section>
      </div>

      {usuarioPendente && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => {
            if (!salvandoStatus) setUsuarioPendente(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-confirmacao"
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--foreground)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-2xl font-bold text-amber-500">
                !
              </div>

              <div>
                <h2
                  id="titulo-confirmacao"
                  className="text-xl font-bold"
                >
                  Confirmar{' '}
                  {usuarioPendente.ativo ? 'desativação' : 'ativação'}
                </h2>

                <p className="text-sm opacity-70">
                  Confirmação de segurança
                </p>
              </div>
            </div>

            <p className="mb-6 text-sm leading-relaxed opacity-80">
              Tem certeza de que deseja{' '}
              {usuarioPendente.ativo ? 'desativar' : 'ativar'} o usuário{' '}
              <strong>{usuarioPendente.nome}</strong>?
            </p>

            <div className="flex flex-wrap justify-end gap-3">
              <button
                onClick={() => setUsuarioPendente(null)}
                disabled={salvandoStatus}
                className="rounded-lg border border-[var(--border)] px-5 py-2 font-bold transition hover:opacity-70 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancelar
              </button>

              <button
                onClick={confirmarAlteracaoStatus}
                disabled={salvandoStatus}
                className={`rounded-lg px-5 py-2 font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                  usuarioPendente.ativo
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {salvandoStatus
                  ? 'Aguarde...'
                  : `Sim, ${usuarioPendente.ativo ? 'desativar' : 'ativar'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
