import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, getAdminFromRequest } from '@/lib/supabase'
import { createActivityLog } from '@/services/file.service'

async function getAdmin(request: NextRequest) {
  const { admin } = await getAdminFromRequest(request)
  return admin
}

// POST /api/admin/files/[id]/restore - Khôi phục từ thùng rác
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabaseClient = createServerClient()

    // Lấy thông tin file trước khi khôi phục
    const { data: file, error: fetchError } = await supabaseClient
      .from('files')
      .select('*')
      .eq('id', params.id)
      .single()

    if (fetchError || !file) {
      return NextResponse.json({ error: 'Không tìm thấy tài liệu' }, { status: 404 })
    }

    // Kiểm tra danh mục/thư mục còn tồn tại không
    // Nếu không tồn tại, đặt về null
    let category_id = file.category_id
    let folder_id = file.folder_id

    if (category_id) {
      const { data: cat } = await supabaseClient
        .from('categories')
        .select('id')
        .eq('id', category_id)
        .single()
      if (!cat) category_id = null
    }

    if (folder_id) {
      const { data: fol } = await supabaseClient
        .from('folders')
        .select('id')
        .eq('id', folder_id)
        .single()
      if (!fol) folder_id = null
    }

    // Khôi phục file
    const { data, error } = await supabaseClient
      .from('files')
      .update({
        status: 'active',
        deleted_at: null,
        category_id,
        folder_id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select()
      .single()

    if (error) throw error

    await createActivityLog({
      admin_id: admin.id,
      action: 'restore',
      target_type: 'file',
      target_id: params.id,
      metadata: { restored_category_id: category_id, restored_folder_id: folder_id },
    })

    return NextResponse.json({ message: 'Đã khôi phục tài liệu', file: data })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE /api/admin/files/[id]/purge - Xóa vĩnh viễn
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

    // Lấy thông tin storage_key để xóa file vật lý
    const { data: file, error: fetchError } = await supabaseClient
      .from('files')
      .select('storage_key, original_filename, title')
      .eq('id', params.id)
      .single()

    if (fetchError || !file) {
      return NextResponse.json({ error: 'Không tìm thấy tài liệu' }, { status: 404 })
    }

    // Xóa file vật lý từ storage
    await supabaseClient.storage.from('files').remove([file.storage_key])

    // Xóa các phiên bản liên quan
    await supabaseClient.from('file_versions').delete().eq('file_id', params.id)

    // Xóa các download logs liên quan
    await supabaseClient.from('download_logs').delete().eq('file_id', params.id)

    // Xóa file metadata
    const { error } = await supabaseClient.from('files').delete().eq('id', params.id)
    if (error) throw error

    await createActivityLog({
      admin_id: admin.id,
      action: 'purge',
      target_type: 'file',
      target_id: params.id,
      metadata: { title: file.title, original_filename: file.original_filename },
    })

    return NextResponse.json({ message: 'Đã xóa vĩnh viễn tài liệu' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
