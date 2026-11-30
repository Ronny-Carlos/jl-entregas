
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import MenuLateral from '@/components/MenuLateral'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()

  const [perfil, setPerfil] = useState<any>(null)

  useEffect(() => {
    let ativo = true

    async function verificarAcesso() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        await supabase.auth.signOut()
        router.replace('/login')
        return
      }

      const { data: dadosPerfil, error: perfilError } =
        await supabase
          .from('perfis')
          .select('id, nome, cargo, ativo, empresa_id')
          .eq('id', user.id)
          .single()

      if (perfilError || !dadosPerfil || !dadosPerfil.ativo || !dadosPerfil.empresa_id) {
        await supabase.auth.signOut()

        if (ativo) {
          router.replace('/login')
        }

        return
      }

      const { data: empresa, error: empresaError } =
        await supabase
          .from('empresas')
          .select('ativo')
          .eq('id', dadosPerfil.empresa_id)
          .single()

      if (empresaError || !empresa || !empresa.ativo) {
        await supabase.auth.signOut()

        if (ativo) {
          router.replace('/login')
        }

        return
      }

      if (ativo) {
        setPerfil(dadosPerfil)
      }
    }

    verificarAcesso()

    const intervalo = window.setInterval(() => {
      verificarAcesso()
    }, 15000)

    return () => {
      ativo = false
      window.clearInterval(intervalo)
    }
  }, [router])

  if (!perfil) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-900 text-white">
        Carregando...
      </main>
    )
  }

  return (
    <main className="flex min-h-screen bg-zinc-900 text-white">
      <MenuLateral
        nome={perfil.nome}
        cargo={perfil.cargo}
      />

      <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        {children}
      </div>
    </main>
  )
}
