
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
    `group flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${itemAtivo(rota)
      ? 'border border-blue-500/20 bg-blue-600 text-white shadow-md shadow-blue-600/10'
      : 'border border-transparent text-[var(--foreground)] opacity-75 hover:border-[var(--border)] hover:bg-[var(--background)] hover:opacity-100'
    }`

  const conteudoMenu = (
    <nav className="flex flex-col gap-2 p-4">
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
        Menu principal
      </p>

      <button
        onClick={() => navegar('/dashboard')}
        className={linkClass('/dashboard')}
        aria-current={itemAtivo('/dashboard') ? 'page' : undefined}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/5 text-lg dark:bg-white/5">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
        </span>
        <span>Dashboard</span>

        {itemAtivo('/dashboard') && (
          <span className="ml-auto h-2 w-2 rounded-full bg-white" />
        )}
      </button>

      {(cargo === 'master' || cargo === 'vendedor') && (
        <button
          onClick={() => navegar('/dashboard/relatorios')}
          className={linkClass('/dashboard/relatorios')}
          aria-current={itemAtivo('/dashboard/relatorios') ? 'page' : undefined}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/5 dark:bg-white/5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path d="M3 3v18h18" />
              <path d="M18 17V9M13 17V5M8 17v-3" />
            </svg>
          </span>
          <span>Relatórios</span>
          {itemAtivo('/dashboard/relatorios') && (
            <span className="ml-auto h-2 w-2 rounded-full bg-white" />
          )}
        </button>
      )}

      {cargo === 'master' && (
        <button
          onClick={() => navegar('/dashboard/usuarios')}
          className={linkClass('/dashboard/usuarios')}
          aria-current={itemAtivo('/dashboard/usuarios') ? 'page' : undefined}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/5 text-lg dark:bg-white/5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="10" cy="7" r="4" />
              <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </span>
          <span>Usuários</span>
          {itemAtivo('/dashboard/usuarios') && (
            <span className="ml-auto h-2 w-2 rounded-full bg-white" />
          )}
        </button>
      )}
    </nav>
  )

  const rodape = (
    <div className="border-t border-[var(--border)] p-4">
      <div className="mb-3 flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
          {(nome || 'U').trim().charAt(0).toUpperCase()}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[var(--foreground)]">
            {nome || 'Usuário'}
          </p>
          <p className="mt-1 truncate text-xs capitalize text-gray-500 dark:text-gray-400">
            {cargo || 'Perfil'}
          </p>
        </div>
      </div>

      <button
        onClick={sair}
        className="flex w-full items-center gap-3 rounded-xl border border-transparent px-4 py-3 text-sm font-semibold text-red-600 transition-all hover:border-red-500/20 hover:bg-red-500/10 dark:text-red-400"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
            <path d="M10 17l5-5-5-5" />
            <path d="M15 12H3" />
            <path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" />
          </svg>
        </span>
        Sair do sistema
      </button>
    </div>
  )

  return (
    <>
      {/* CABEÇALHO MOBILE */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 md:hidden">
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
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] transition hover:opacity-75"
          aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={menuAberto}
        >
          {menuAberto ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </header>

      {/* FUNDO DO MENU MOBILE */}
      {menuAberto && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setMenuAberto(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* MENU MOBILE */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] shadow-2xl transition-transform duration-300 md:hidden ${menuAberto ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div>
          <div className="flex h-24 items-center justify-between border-b border-[var(--border)] px-4">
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
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--foreground)] transition hover:bg-[var(--background)]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {conteudoMenu}
        </div>

        {rodape}
      </aside>

      {/* MENU DESKTOP */}
      <aside className="hidden min-h-screen w-64 shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] md:flex">
        <div>
          <div className="flex h-24 items-center justify-center border-b border-[var(--border)] px-4">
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
