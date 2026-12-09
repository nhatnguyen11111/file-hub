import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, getAdminFromRequest } from '@/lib/supabase'
import { createActivityLog } from '@/services/file.service'

async function getAdmin(request: NextRequest) {
  const { admin } = await getAdminFromRequest(request)
  return admin
}

// GET /api/admin/categories/[id] - Chi tiết danh mục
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
      .from('categories')
      .select('*')
      .eq('id', params.id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Không tìm thấy danh mục' }, { status: 404 })
      }
      throw error
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PUT /api/admin/categories/[id] - Cập nhật danh mục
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
      .from('categories')
      .update({
        name: body.name,
        slug: body.slug,
        description: body.description || null,
        icon: body.icon || null,
        color: body.color || null,
        status: body.status,
        sort_order: body.sort_order || 0,
        parent_id: body.parent_id || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single()

    if (error) throw error

    await createActivityLog({
      admin_id: admin.id,
      action: 'update_category',
      target_type: 'category',
      target_id: params.id,
      metadata: body,
    })

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/admin/categories/[id] - Xóa danh mục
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

    // Kiểm tra có file nào đang sử dụng danh mục này không
    const { data: files } = await supabaseClient
      .from('files')
      .select('id')
      .eq('category_id', params.id)
      .limit(1)

    if (files && files.length > 0) {
      return NextResponse.json(
        { error: 'Không thể xóa danh mục đang có tài liệu' },
        { status: 400 }
      )
    }

    const { error } = await supabaseClient.from('categories').delete().eq('id', params.id)
    if (error) throw error

    await createActivityLog({
      admin_id: admin.id,
      action: 'delete_category',
      target_type: 'category',
      target_id: params.id,
    })

    return NextResponse.json({ message: 'Đã xóa danh mục' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
