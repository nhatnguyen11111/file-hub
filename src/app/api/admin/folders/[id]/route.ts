import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, getAdminFromRequest } from '@/lib/supabase'
import { createActivityLog } from '@/services/file.service'

async function getAdmin(request: NextRequest) {
  const { admin } = await getAdminFromRequest(request)
  return admin
}

// GET /api/admin/folders/[id]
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

    return NextResponse.json(data)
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
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const supabaseClient = createServerClient()

    const { data, error } = await supabaseClient
      .from('folders')
      .update({
        name: body.name,
        slug: body.slug,
        description: body.description || null,
        parent_id: body.parent_id || null,
        category_id: body.category_id || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single()

    if (error) throw error

    await createActivityLog({
      admin_id: admin.id,
      action: 'update_folder',
      target_type: 'folder',
      target_id: params.id,
      metadata: body,
    })

    return NextResponse.json(data)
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
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabaseClient = createServerClient()

    // Kiểm tra có thư mục con nào không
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

    // Kiểm tra có file nào không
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

    await createActivityLog({
      admin_id: admin.id,
      action: 'delete_folder',
      target_type: 'folder',
      target_id: params.id,
    })

    return NextResponse.json({ message: 'Đã xóa thư mục' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
