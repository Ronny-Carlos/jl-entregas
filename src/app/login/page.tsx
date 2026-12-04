'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '@/lib/supabase'
import toast, { Toaster } from 'react-hot-toast'
import { useRouter } from 'next/navigation'

const CHAVE_EMAIL = '4rp_email_salvo'

export default function LoginPage() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [lembrarAcesso, setLembrarAcesso] = useState(false)
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false)

  useEffect(() => {
    const emailSalvo = localStorage.getItem(CHAVE_EMAIL)

    if (emailSalvo) {
      setEmail(emailSalvo)
      setLembrarAcesso(true)
    }
  }, [])

  async function solicitarRecuperacao() {
    const emailInformado = email.trim()

    if (!emailInformado) {
      toast.error('Informe seu e-mail para receber o link de recuperação.')
      return
    }

    setEnviandoRecuperacao(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(emailInformado, {
        redirectTo: `${window.location.origin}/redefinir-senha`,
      })

      if (error) {
        console.error('Erro ao solicitar recuperação de senha:', error)
        toast.error('Não foi possível enviar o e-mail de recuperação.')
        return
      }

      toast.success('Se o e-mail estiver cadastrado, você receberá o link de recuperação.')
    } catch (error) {
      console.error('Erro inesperado na recuperação de senha:', error)
      toast.error('Ocorreu um erro ao solicitar a recuperação.')
    } finally {
      setEnviandoRecuperacao(false)
    }
  }

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (carregando) return

    setCarregando(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: senha,
      })

      if (error) {
        toast.error(error.message)
        return
      }

      const user = data.user

      const { data: perfil, error: perfilError } = await supabase
        .from('perfis')
        .select('ativo, empresa_id')
        .eq('id', user.id)
        .single()

      if (perfilError || !perfil) {
        await supabase.auth.signOut()
        toast.error('Erro ao verificar usuário.')
        return
      }

      if (!perfil.ativo) {
        await supabase.auth.signOut()
        toast.error(
          'Seu usuário está desativado. Entre em contato com o administrador.'
        )
        return
      }

      if (!perfil.empresa_id) {
        await supabase.auth.signOut()
        toast.error('Seu usuário não possui uma empresa vinculada.')
        return
      }

      const {
        data: empresaAtiva,
        error: empresaError,
      } = await supabase.rpc('empresa_do_usuario_esta_ativa')

      if (empresaError || empresaAtiva === null) {
        await supabase.auth.signOut()
        console.error(
          'Erro ao verificar situação da empresa:',
          empresaError
        )
        toast.error(
          'Não foi possível verificar a situação da empresa.'
        )
        return
      }

      if (!empresaAtiva) {
        await supabase.auth.signOut()
        toast.error(
          'Esta empresa está desativada. Entre em contato com o administrador da plataforma.'
        )
        return
      }

      // Salva ou remove o e-mail conforme a opção marcada
      if (lembrarAcesso) {
        localStorage.setItem(CHAVE_EMAIL, email.trim())
      } else {
        localStorage.removeItem(CHAVE_EMAIL)
      }

      toast.success('Login realizado!')
      router.push('/dashboard')

    } catch (error) {
      console.error('Erro inesperado no login:', error)
      toast.error('Não foi possível realizar o login.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white p-2 md:h-screen md:min-h-0 md:p-3">
      <Toaster position="top-right" />

      <div className="relative grid w-full max-w-7xl overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-2xl md:h-full md:min-h-0 md:grid-cols-2">

        {/* LADO ESQUERDO */}
        <section className="relative flex flex-col items-center justify-center overflow-hidden bg-[#092957] px-6 py-10 text-center text-white md:py-6">

          <div className="absolute -left-20 -top-20 h-56 w-56 rounded-full border-[28px] border-orange-500" />

          <div className="absolute -bottom-28 -right-24 h-64 w-64 rounded-full border-[28px] border-orange-500" />

          <div className="relative z-10">

            <div className="flex items-center justify-center gap-2">
              <span className="text-6xl font-black italic tracking-tighter md:text-7xl">
                4RP
              </span>

              <svg
                viewBox="0 0 100 75"
                className="w-20 text-white md:w-24"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 15h55v40H5z" />
                <path d="M60 30h20l15 17v8H60z" />
                <circle cx="25" cy="60" r="9" fill="#F97316" />
                <circle cx="78" cy="60" r="9" fill="#F97316" />
                <path d="M15 25h30M15 35h25" />
              </svg>
            </div>

            <div className="-mt-2 text-5xl font-black italic tracking-tight text-orange-500 md:text-6xl">
              Entregas
            </div>

            <div className="mt-5 flex items-center justify-center gap-3">
              <div className="h-1 w-8 rounded-full bg-orange-500" />

              <p className="text-sm font-semibold italic">
                Sistema de Gerenciamento de Entregas
              </p>

              <div className="h-1 w-8 rounded-full bg-orange-500" />
            </div>

            <div className="mt-10 md:mt-8">
              <p className="text-2xl font-bold">
                Gestão inteligente.
              </p>

              <p className="mt-2 text-base text-blue-100">
                Mais controle e eficiência nas suas entregas.
              </p>
            </div>

          </div>
        </section>

        {/* LADO DIREITO */}
        <section className="flex items-center justify-center bg-[#F5F8FC] px-6 py-8 md:px-12 md:py-5">

          <div className="w-full max-w-md">

            <div className="mb-7 text-center md:mb-6">
              <h1 className="text-3xl font-extrabold text-[#092957] md:text-4xl">
                Acesse o sistema
              </h1>

              <div className="mx-auto mt-3 h-1.5 w-24 rounded-full bg-orange-500" />

              <p className="mt-4 text-base text-slate-600">
                Informe seus dados para entrar
              </p>
            </div>

            <form onSubmit={login} className="flex flex-col gap-5">

              {/* E-MAIL */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-[#092957]"
                >
                  E-mail
                </label>

                <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-blue-700 focus-within:ring-2 focus-within:ring-blue-100">

                  <svg
                    viewBox="0 0 24 24"
                    className="mr-3 h-6 w-6 shrink-0 text-[#092957]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21v-2a8 8 0 0 1 16 0v2z" />
                  </svg>

                  <input
                    id="email"
                    type="email"
                    placeholder="Digite seu e-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                    required
                    className="w-full bg-transparent py-4 text-base text-slate-800 outline-none placeholder:text-slate-400"
                  />

                </div>
              </div>

              {/* SENHA */}
              <div>
                <label
                  htmlFor="senha"
                  className="mb-2 block text-sm font-semibold text-[#092957]"
                >
                  Senha
                </label>

                <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-blue-700 focus-within:ring-2 focus-within:ring-blue-100">

                  <svg
                    viewBox="0 0 24 24"
                    className="mr-3 h-6 w-6 shrink-0 text-[#092957]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <rect x="4" y="10" width="16" height="11" rx="2" />
                    <path d="M8 10V7a4 4 0 1 1 8 0v3" />
                  </svg>

                  <input
                    id="senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    placeholder="Digite sua senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    autoComplete="current-password"
                    required
                    className="w-full bg-transparent py-4 text-base text-slate-800 outline-none placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={() => setMostrarSenha(!mostrarSenha)}
                    className="ml-2 text-sm font-semibold text-[#092957] hover:text-orange-600"
                  >
                    {mostrarSenha ? 'Ocultar' : 'Mostrar'}
                  </button>

                </div>
              </div>

              {/* RECUPERAR SENHA */}
              <div className="-mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={solicitarRecuperacao}
                  disabled={enviandoRecuperacao}
                  className="text-sm font-semibold text-[#092957] transition hover:text-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {enviandoRecuperacao ? 'Enviando...' : 'Esqueci minha senha'}
                </button>
              </div>

              {/* LEMBRAR ACESSO */}
              <div className="-mt-1 flex items-center">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={lembrarAcesso}
                    onChange={(e) => setLembrarAcesso(e.target.checked)}
                    className="h-4 w-4 cursor-pointer accent-[#092957]"
                  />
                  Lembrar meu acesso
                </label>
              </div>

              {/* BOTÃO ENTRAR */}
              <button
                type="submit"
                disabled={carregando}
                className="mt-1 flex w-full items-center justify-center gap-3 rounded-xl bg-[#092957] px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-[#123D78] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {carregando ? 'Verificando acesso...' : 'Entrar'}

                {!carregando && (
                  <span className="text-2xl">→</span>
                )}
              </button>

            </form>

            <div className="mt-8 text-center text-xs text-slate-500 md:mt-6">
              4RP Entregas © {new Date().getFullYear()}

              <p className="mt-1">
                Sistema de Gerenciamento de Entregas
              </p>
            </div>

          </div>
        </section>

      </div>
    </main>
  )
}