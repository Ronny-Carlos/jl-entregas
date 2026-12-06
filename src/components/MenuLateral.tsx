
'use client'

import { useState } from 'react'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type Props = {
  nome?: string
  cargo?: string
}

export default function MenuLateral({ nome, cargo }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [menuAberto, setMenuAberto] = useState(false)

  async function sair() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  function navegar(rota: string) {
    router.push(rota)
    setMenuAberto(false)
  }

  const itemAtivo = (rota: string) => pathname === rota

  const linkClass = (rota: string) =>
    `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
      itemAtivo(rota)
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`

  return (
    <>
      {/* CABEÇALHO MOBILE */}
      <header className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 bg-[#092957] px-4 md:hidden">
        <Image
          src="/logo-4rp.png"
          alt="4RP Entregas"
          width={150}
          height={65}
          priority
          className="h-auto max-h-16 w-auto object-contain"
        />

        <button
          onClick={() => setMenuAberto(!menuAberto)}
          className="rounded-lg bg-blue-600 px-4 py-2 text-xl text-white"
          aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuAberto}
        >
          {menuAberto ? '✕' : '☰'}
        </button>
      </header>

      {/* FUNDO DO MENU MOBILE */}
      {menuAberto && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setMenuAberto(false)}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      {/* MENU MOBILE */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between border-r border-blue-900 bg-[#092957] text-white transition-transform duration-300 md:hidden ${
          menuAberto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex h-32 items-center justify-center border-b border-white/10 px-5">
            <Image
              src="/logo-4rp.png"
              alt="4RP Entregas"
              width={230}
              height={100}
              className="h-auto max-h-24 w-auto max-w-full object-contain"
            />
          </div>

          <nav className="flex flex-col gap-2 p-4">
            <p className="mb-2 px-3 text-xs font-bold uppercase tracking-widest text-blue-300">
              Menu principal
            </p>

            <button
              onClick={() => navegar('/dashboard')}
              className={linkClass('/dashboard')}
            >
              🏠 Dashboard
            </button>

            {cargo === 'master' && (
              <button
                onClick={() => navegar('/dashboard/usuarios')}
                className={linkClass('/dashboard/usuarios')}
              >
                👥 Usuários
              </button>
            )}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 rounded-xl bg-white/10 p-3">
            <p className="truncate font-bold text-white">
              {nome || 'Usuário'}
            </p>
            <p className="mt-1 text-xs capitalize text-blue-200">
              {cargo || 'Perfil'}
            </p>
          </div>

          <button
            onClick={sair}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-semibold text-red-200 transition hover:bg-red-500/20 hover:text-white"
          >
            🚪 Sair do sistema
          </button>
        </div>
      </aside>

      {/* MENU DESKTOP */}
      <aside className="hidden min-h-screen w-72 shrink-0 flex-col justify-between border-r border-blue-900 bg-[#092957] text-white md:flex">
        <div>
          <div className="flex h-32 items-center justify-center border-b border-white/10 px-5">
            <Image
              src="/logo-4rp.png"
              alt="4RP Entregas"
              width={230}
              height={100}
              priority
              className="h-auto max-h-24 w-auto max-w-full object-contain"
            />
          </div>

          <nav className="flex flex-col gap-2 p-4">
            <p className="mb-2 px-3 text-xs font-bold uppercase tracking-widest text-blue-300">
              Menu principal
            </p>

            <button
              onClick={() => navegar('/dashboard')}
              className={linkClass('/dashboard')}
            >
              🏠 Dashboard
            </button>

            {cargo === 'master' && (
              <button
                onClick={() => navegar('/dashboard/usuarios')}
                className={linkClass('/dashboard/usuarios')}
              >
                👥 Usuários
              </button>
            )}
          </nav>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="mb-4 rounded-xl bg-white/10 p-3">
            <p className="truncate font-bold text-white">
              {nome || 'Usuário'}
            </p>
            <p className="mt-1 text-xs capitalize text-blue-200">
              {cargo || 'Perfil'}
            </p>
          </div>

          <button
            onClick={sair}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-semibold text-red-200 transition hover:bg-red-500/20 hover:text-white"
          >
            🚪 Sair do sistema
          </button>
        </div>
      </aside>
    </>
  )
}
