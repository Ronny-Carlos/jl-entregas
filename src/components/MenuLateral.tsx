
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
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20'
        : 'text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-white'
    }`

  const conteudoMenu = (
    <>
      <nav className="flex flex-col gap-2 p-4">
        <p className="mb-2 px-3 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">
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
    </>
  )

  const rodape = (
    <div className="border-t border-gray-200 p-4 dark:border-white/10">
      <div className="mb-3 rounded-xl bg-gray-100 p-3 dark:bg-[#262626]">
        <p className="truncate font-bold text-gray-900 dark:text-white">
          {nome || 'Usuário'}
        </p>
        <p className="mt-1 text-xs capitalize text-gray-500 dark:text-gray-400">
          {cargo || 'Perfil'}
        </p>
      </div>

      <button
        onClick={sair}
        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-semibold text-red-600 transition hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-500/10"
      >
        🚪 Sair do sistema
      </button>
    </div>
  )

  return (
    <>
      {/* CABEÇALHO MOBILE */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 dark:border-white/10 dark:bg-[#171717] md:hidden">
        <Image
          src="/logo-4rp.png"
          alt="4RP Entregas"
          width={145}
          height={60}
          priority
          className="h-auto max-h-12 w-auto object-contain"
        />

        <button
          onClick={() => setMenuAberto(!menuAberto)}
          className="rounded-lg bg-gray-100 px-4 py-2 text-xl text-gray-800 transition hover:bg-gray-200 dark:bg-[#262626] dark:text-white dark:hover:bg-[#333333]"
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
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between border-r border-gray-200 bg-white text-gray-900 shadow-2xl transition-transform duration-300 dark:border-white/10 dark:bg-[#171717] dark:text-white md:hidden ${
          menuAberto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex h-24 items-center justify-between border-b border-gray-200 px-4 dark:border-white/10">
            <Image
              src="/logo-4rp.png"
              alt="4RP Entregas"
              width={190}
              height={80}
              className="h-auto max-h-16 w-auto max-w-[190px] object-contain"
            />

            <button
              onClick={() => setMenuAberto(false)}
              aria-label="Fechar menu"
              className="rounded-lg bg-gray-100 px-3 py-2 text-lg text-gray-700 transition hover:bg-gray-200 dark:bg-[#262626] dark:text-gray-300 dark:hover:bg-[#383838]"
            >
              ✕
            </button>
          </div>

          {conteudoMenu}
        </div>

        {rodape}
      </aside>

      {/* MENU DESKTOP */}
      <aside className="hidden min-h-screen w-64 shrink-0 flex-col justify-between border-r border-gray-200 bg-white text-gray-900 dark:border-white/10 dark:bg-[#171717] dark:text-white md:flex">
        <div>
          <div className="flex h-24 items-center justify-center border-b border-gray-200 px-4 dark:border-white/10">
            <Image
              src="/logo-4rp.png"
              alt="4RP Entregas"
              width={200}
              height={85}
              priority
              className="h-auto max-h-16 w-auto max-w-full object-contain"
            />
          </div>

          {conteudoMenu}
        </div>

        {rodape}
      </aside>
    </>
  )
}
