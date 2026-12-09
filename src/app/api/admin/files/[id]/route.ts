import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, getAdminFromRequest } from '@/lib/supabase'
import { createActivityLog } from '@/services/file.service'

async function getAdmin(request: NextRequest) {
  const { admin } = await getAdminFromRequest(request)
  return admin
}

// GET /api/admin/files/[id] - Chi tiết tài liệu (admin)
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabaseClient = createServerClient()
    const { data, error } = await supabaseClient
      .from('files')
      .select(`
        *,
        categories (id, name, slug, icon, color),
        folders (id, name, slug),
        file_versions (*)
      `)
      .eq('id', params.id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Không tìm thấy tài liệu' }, { status: 404 })
      }
      throw error
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PATCH /api/admin/files/[id] - Cập nhật tài liệu
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const supabaseClient = createServerClient()

    const { data, error } = await supabaseClient
      .from('files')
      .update({
        title: body.title,
        description: body.description,
        category_id: body.category_id || null,
        folder_id: body.folder_id || null,
        visibility: body.visibility,
        download_enabled: body.download_enabled,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single()

    if (error) throw error

    await createActivityLog({
      admin_id: admin.id,
      action: 'update',
      target_type: 'file',
      target_id: params.id,
      metadata: { changes: body },
    })

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/admin/files/[id] - Xóa tài liệu (chuyển vào thùng rác)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabaseClient = createServerClient()

    const { data, error } = await supabaseClient
      .from('files')
      .update({ status: 'deleted', deleted_at: new Date().toISOString() })
      .eq('id', params.id)
      .select()
      .single()

    if (error) throw error

    await createActivityLog({
      admin_id: admin.id,
      action: 'delete',
      target_type: 'file',
      target_id: params.id,
      metadata: { status: 'soft_delete' },
    })

    return NextResponse.json({ message: 'Đã chuyển vào thùng rác' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
