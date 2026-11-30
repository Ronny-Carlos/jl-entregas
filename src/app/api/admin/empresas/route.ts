
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Verifica se o solicitante é administrador ativo da plataforma.
async function verificarAdministrador(req: Request) {
  const authorization = req.headers.get('Authorization')

  if (!authorization?.startsWith('Bearer ')) {
    return { autorizado: false, status: 401 }
  }

  const token = authorization.slice(7)

  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(token)

  if (authError || !user) {
    return { autorizado: false, status: 401 }
  }

  const { data: administrador, error: adminError } =
    await supabaseAdmin
      .from('administradores_plataforma')
      .select('id')
      .eq('id', user.id)
      .eq('ativo', true)
      .maybeSingle()

  if (adminError || !administrador) {
    return { autorizado: false, status: 403 }
  }

  return { autorizado: true, status: 200 }
}

// Remove os registros criados caso ocorra alguma falha.
async function limparCadastro(
  usuarioId: string | null,
  empresaId: string | null
) {
  if (usuarioId) {
    const { error } =
      await supabaseAdmin.auth.admin.deleteUser(usuarioId)

    if (error) {
      console.error('Erro ao remover usuário:', error)
    }
  }

  if (empresaId) {
    const { error } = await supabaseAdmin
      .from('empresas')
      .delete()
      .eq('id', empresaId)

    if (error) {
      console.error('Erro ao remover empresa:', error)
    }
  }
}

// CADASTRAR EMPRESA E USUÁRIO MASTER
export async function POST(req: Request) {
  let empresaId: string | null = null
  let usuarioId: string | null = null

  try {
    // 1. Verifica a autorização.
    const acesso = await verificarAdministrador(req)

    if (!acesso.autorizado) {
      return NextResponse.json(
        {
          error:
            acesso.status === 401
              ? 'Acesso não autorizado ou sessão expirada.'
              : 'Você não tem permissão para cadastrar empresas.',
        },
        { status: acesso.status }
      )
    }

    // 2. Recebe e valida o JSON.
    let body

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Dados enviados em formato inválido.' },
        { status: 400 }
      )
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Dados inválidos.' },
        { status: 400 }
      )
    }

    const nomeEmpresa = String(body.nomeEmpresa || '').trim()
    const nomeMaster = String(body.nomeMaster || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const senha = String(body.senha || '')

    if (!nomeEmpresa || !nomeMaster || !email || !senha) {
      return NextResponse.json(
        { error: 'Preencha todos os campos.' },
        { status: 400 }
      )
    }

    if (nomeEmpresa.length > 100 || nomeMaster.length > 100) {
      return NextResponse.json(
        { error: 'Os nomes devem ter no máximo 100 caracteres.' },
        { status: 400 }
      )
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return NextResponse.json(
        { error: 'Informe um endereço de e-mail válido.' },
        { status: 400 }
      )
    }

    if (senha.length < 6 || senha.length > 72) {
      return NextResponse.json(
        { error: 'A senha deve ter entre 6 e 72 caracteres.' },
        { status: 400 }
      )
    }

    // 3. Cria a empresa.
    const { data: empresa, error: empresaError } =
      await supabaseAdmin
        .from('empresas')
        .insert({
          nome: nomeEmpresa,
          ativo: true,
        })
        .select('id, nome, ativo')
        .single()

    if (empresaError || !empresa) {
      console.error('Erro ao criar empresa:', empresaError)

      return NextResponse.json(
        { error: 'Não foi possível cadastrar a empresa.' },
        { status: 400 }
      )
    }

    empresaId = empresa.id

    // 4. Cria o usuário master no Authentication.
    const {
      data: authData,
      error: usuarioError,
    } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
    })

    if (usuarioError || !authData.user) {
      console.error('Erro ao criar usuário master:', usuarioError)

      await limparCadastro(null, empresaId)
      empresaId = null

      return NextResponse.json(
        { error: 'Não foi possível criar o usuário master.' },
        { status: 400 }
      )
    }

    usuarioId = authData.user.id

    // 5. Cria o perfil master vinculado à empresa.
    const { data: perfil, error: perfilError } =
      await supabaseAdmin
        .from('perfis')
        .insert({
          id: usuarioId,
          nome: nomeMaster,
          email,
          cargo: 'master',
          ativo: true,
          empresa_id: empresaId,
        })
        .select('id, nome, email, cargo, ativo, empresa_id')
        .single()

    if (perfilError || !perfil) {
      console.error('Erro ao criar perfil master:', perfilError)

      await limparCadastro(usuarioId, empresaId)
      usuarioId = null
      empresaId = null

      return NextResponse.json(
        { error: 'Não foi possível criar o perfil master.' },
        { status: 400 }
      )
    }

    // 6. Retorna os dados do cadastro.
    return NextResponse.json({
      success: true,
      message: 'Empresa e usuário master cadastrados com sucesso.',
      empresa,
      master: perfil,
    })

  } catch (error) {
    console.error('Erro interno ao cadastrar empresa:', error)

    try {
      await limparCadastro(usuarioId, empresaId)
    } catch (cleanupError) {
      console.error('Erro durante a limpeza do cadastro:', cleanupError)
    }

    return NextResponse.json(
      { error: 'Erro interno do servidor.' },
      { status: 500 }
    )
  }
}

// LISTAR EMPRESAS
export async function GET(req: Request) {
  try {
    // 1. Verifica a autorização.
    const acesso = await verificarAdministrador(req)

    if (!acesso.autorizado) {
      return NextResponse.json(
        {
          error:
            acesso.status === 401
              ? 'Acesso não autorizado ou sessão expirada.'
              : 'Você não tem permissão para visualizar empresas.',
        },
        { status: acesso.status }
      )
    }

    // 2. Busca as empresas.
    const { data: empresas, error } = await supabaseAdmin
      .from('empresas')
      .select('id, nome, ativo, created_at')
      .order('nome')

    if (error) {
      console.error('Erro ao buscar empresas:', error)

      return NextResponse.json(
        { error: 'Não foi possível carregar as empresas.' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      empresas: empresas || [],
    })

  } catch (error) {
    console.error('Erro ao listar empresas:', error)

    return NextResponse.json(
      { error: 'Erro interno do servidor.' },
      { status: 500 }
    )
  }
}

// ALTERAR STATUS DA EMPRESA
export async function PATCH(req: Request) {
  try {
    // 1. Verifica a autorização.
    const acesso = await verificarAdministrador(req)

    if (!acesso.autorizado) {
      return NextResponse.json(
        {
          error:
            acesso.status === 401
              ? 'Acesso não autorizado ou sessão expirada.'
              : 'Você não tem permissão para alterar empresas.',
        },
        { status: acesso.status }
      )
    }

    // 2. Recebe e valida o JSON.
    let body

    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Dados enviados em formato inválido.' },
        { status: 400 }
      )
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json(
        { error: 'Dados inválidos.' },
        { status: 400 }
      )
    }

    const empresaId = String(body.empresaId || '').trim()

    const uuidValido =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

    if (
      !uuidValido.test(empresaId) ||
      typeof body.ativo !== 'boolean'
    ) {
      return NextResponse.json(
        { error: 'Dados inválidos para alterar a empresa.' },
        { status: 400 }
      )
    }

    // 3. Atualiza o status da empresa.
    const { data: empresa, error: updateError } =
      await supabaseAdmin
        .from('empresas')
        .update({ ativo: body.ativo })
        .eq('id', empresaId)
        .select('id, nome, ativo')
        .single()

    if (updateError || !empresa) {
      console.error('Erro ao atualizar empresa:', updateError)

      return NextResponse.json(
        { error: 'Não foi possível atualizar a empresa.' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      message: body.ativo
        ? 'Empresa ativada com sucesso.'
        : 'Empresa desativada com sucesso.',
      empresa,
    })

  } catch (error) {
    console.error('Erro ao alterar status da empresa:', error)

    return NextResponse.json(
      { error: 'Erro interno do servidor.' },
      { status: 500 }
    )
  }
}
