import { NextRequest, NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/supabase'
import { hashFolderPassword } from '@/lib/folder-password'

function toSlug(name: string) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// GET /api/admin/folders
export async function GET(request: NextRequest) {
  try {
    const { admin, supabase } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const category_id = searchParams.get('category_id') || undefined
    const parent_id = searchParams.get('parent_id') || undefined

    let query = supabase
      .from('folders')
      .select('*, categories (id, name)')
      .order('name', { ascending: true })

    if (category_id) query = query.eq('category_id', category_id)
    if (parent_id) query = query.eq('parent_id', parent_id)

    const { data, error } = await query
    if (error) throw error

    const sanitized = (data || []).map((f: any) => {
      const { password_hash, categories, ...rest } = f
      return {
        ...rest,
        category: categories || null,
        has_password: Boolean(password_hash),
      }
    })

    return NextResponse.json(sanitized)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/admin/folders
export async function POST(request: NextRequest) {
  try {
    const { admin, supabase } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const name = String(body.name || '').trim()
    if (!name) {
      return NextResponse.json({ error: 'Tên thư mục không được để trống' }, { status: 400 })
    }

    const slug = String(body.slug || '').trim().toLowerCase() || toSlug(name)
    const rawPassword = typeof body.password === 'string' ? body.password.trim() : ''

    const insertPayload: Record<string, any> = {
      name,
      slug,
      description: body.description || null,
      parent_id: body.parent_id || null,
      category_id: body.category_id || null,
    }
    if (rawPassword) {
      insertPayload.password_hash = hashFolderPassword(rawPassword)
    }

    const { data: folder, error } = await supabase
      .from('folders')
      .insert(insertPayload)
      .select()
      .single()

    if (error) throw error

    try {
      await supabase.from('activity_logs').insert({
        admin_id: admin.id,
        action: 'create_folder',
        target_type: 'folder',
        target_id: folder.id,
        metadata: { name: folder.name, has_password: Boolean(rawPassword) },
      })
    } catch {
      // Ignore log error
    }

    const { password_hash, ...safeFolder } = folder as any
    return NextResponse.json({ ...safeFolder, has_password: Boolean(password_hash) }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
