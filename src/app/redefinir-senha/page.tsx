
'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import toast, { Toaster } from 'react-hot-toast'

export default function RedefinirSenhaPage() {
  const router = useRouter()

  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [mostrarSenha, setMostrarSenha] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [verificando, setVerificando] = useState(true)
  const [sessaoValida, setSessaoValida] = useState(false)

  useEffect(() => {
    let ativo = true

    async function verificarSessao() {
      const { data, error } = await supabase.auth.getSession()

      if (!ativo) return

      if (error || !data.session) {
        setSessaoValida(false)
      } else {
        setSessaoValida(true)
      }

      setVerificando(false)
    }

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!ativo) return

        if (event === 'PASSWORD_RECOVERY' && session) {
          setSessaoValida(true)
          setVerificando(false)
        }
      }
    )

    verificarSessao()

    return () => {
      ativo = false
      listener.subscription.unsubscribe()
    }
  }, [])

  async function salvarNovaSenha(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (carregando) return

    if (senha.length < 8) {
      toast.error('A senha deve ter pelo menos 8 caracteres.')
      return
    }

    if (senha !== confirmarSenha) {
      toast.error('As senhas não coincidem.')
      return
    }

    setCarregando(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password: senha,
      })

      if (error) {
        console.error('Erro ao atualizar senha:', error)
        toast.error('Não foi possível atualizar sua senha.')
        return
      }

      toast.success('Senha atualizada com sucesso!')

      await supabase.auth.signOut()

      setTimeout(() => {
        router.push('/login')
      }, 1500)

    } catch (error) {
      console.error('Erro inesperado:', error)
      toast.error('Ocorreu um erro ao atualizar sua senha.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#092957] px-4 py-8">
      <Toaster position="top-right" />

      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl sm:p-10">

        <div className="mb-8 text-center">
          <h1 className="text-3xl font-black italic text-[#092957]">
            4RP <span className="text-orange-500">Entregas</span>
          </h1>

          <div className="mx-auto mt-3 h-1.5 w-20 rounded-full bg-orange-500" />

          <h2 className="mt-6 text-2xl font-bold text-[#092957]">
            Redefinir senha
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Cadastre uma nova senha para acessar o sistema.
          </p>
        </div>

        {verificando ? (
          <p className="py-6 text-center text-sm text-slate-600">
            Verificando link de recuperação...
          </p>
        ) : !sessaoValida ? (
          <div className="text-center">
            <p className="mb-6 text-sm text-red-600">
              Este link é inválido ou expirou. Solicite uma nova recuperação de senha.
            </p>

            <button
              type="button"
              onClick={() => router.push('/login')}
              className="w-full rounded-xl bg-[#092957] px-6 py-4 font-bold text-white transition hover:bg-[#123D78]"
            >
              Voltar ao login
            </button>
          </div>
        ) : (
          <form onSubmit={salvarNovaSenha} className="flex flex-col gap-5">

            <div>
              <label
                htmlFor="nova-senha"
                className="mb-2 block text-sm font-semibold text-[#092957]"
              >
                Nova senha
              </label>

              <input
                id="nova-senha"
                type={mostrarSenha ? 'text' : 'password'}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite a nova senha"
                autoComplete="new-password"
                minLength={8}
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-4 text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="confirmar-senha"
                className="mb-2 block text-sm font-semibold text-[#092957]"
              >
                Confirmar nova senha
              </label>

              <input
                id="confirmar-senha"
                type={mostrarSenha ? 'text' : 'password'}
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Digite novamente a senha"
                autoComplete="new-password"
                minLength={8}
                required
                className="w-full rounded-xl border border-slate-300 px-4 py-4 text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={mostrarSenha}
                onChange={(e) => setMostrarSenha(e.target.checked)}
                className="h-4 w-4 accent-[#092957]"
              />
              Mostrar senhas
            </label>

            <button
              type="submit"
              disabled={carregando}
              className="mt-2 w-full rounded-xl bg-[#092957] px-6 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-[#123D78] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {carregando ? 'Salvando...' : 'Salvar nova senha'}
            </button>

          </form>
        )}

        <p className="mt-8 text-center text-xs text-slate-400">
          4RP Entregas © {new Date().getFullYear()}
        </p>
      </div>
    </main>
  )
}
