import { NextRequest, NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/supabase'
import { hashFolderPassword } from '@/lib/folder-password'

// GET /api/admin/folders/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { admin, supabase: supabaseClient } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await supabaseClient
      .from('folders')
      .select('*')
      .eq('id', params.id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Không tìm thấy thư mục' }, { status: 404 })
      }
      throw error
    }

    const { password_hash, ...safeFolder } = data as any
    return NextResponse.json({ ...safeFolder, has_password: Boolean(password_hash) })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PUT /api/admin/folders/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { admin, supabase: supabaseClient } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const rawPassword = typeof body.password === 'string' ? body.password.trim() : ''

    const updatePayload: Record<string, any> = {
      name: body.name,
      slug: body.slug,
      description: body.description || null,
      parent_id: body.parent_id || null,
      category_id: body.category_id || null,
      updated_at: new Date().toISOString(),
    }

    if (body.remove_password === true) {
      updatePayload.password_hash = null
    } else if (rawPassword) {
      updatePayload.password_hash = hashFolderPassword(rawPassword)
    }

    const { data, error } = await supabaseClient
      .from('folders')
      .update(updatePayload)
      .eq('id', params.id)
      .select()
      .single()

    if (error) throw error

    try {
      await supabaseClient.from('activity_logs').insert({
        admin_id: admin.id,
        action: 'update_folder',
        target_type: 'folder',
        target_id: params.id,
        metadata: { name: body.name, password_updated: Boolean(rawPassword || body.remove_password) },
      })
    } catch {
      // Ignore log error
    }

    const { password_hash, ...safeFolder } = data as any
    return NextResponse.json({ ...safeFolder, has_password: Boolean(password_hash) })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/admin/folders/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { admin, supabase: supabaseClient } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: subfolders } = await supabaseClient
      .from('folders')
      .select('id')
      .eq('parent_id', params.id)
      .limit(1)

    if (subfolders && subfolders.length > 0) {
      return NextResponse.json(
        { error: 'Không thể xóa thư mục có thư mục con' },
        { status: 400 }
      )
    }

    const { data: files } = await supabaseClient
      .from('files')
      .select('id')
      .eq('folder_id', params.id)
      .limit(1)

    if (files && files.length > 0) {
      return NextResponse.json(
        { error: 'Không thể xóa thư mục đang có tài liệu' },
        { status: 400 }
      )
    }

    const { error } = await supabaseClient.from('folders').delete().eq('id', params.id)
    if (error) throw error

    try {
      await supabaseClient.from('activity_logs').insert({
        admin_id: admin.id,
        action: 'delete_folder',
        target_type: 'folder',
        target_id: params.id,
      })
    } catch {
      // Ignore log error
    }

    return NextResponse.json({ message: 'Đã xóa thư mục' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
