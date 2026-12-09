import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, getAdminFromRequest } from '@/lib/supabase'
import { getFiles, createActivityLog } from '@/services/file.service'

// Middleware kiểm tra admin authentication
async function getAdmin(request: NextRequest) {
  const { admin } = await getAdminFromRequest(request)
  return admin
}

// GET /api/admin/files - Lấy tất cả tài liệu (admin)
export async function GET(request: NextRequest) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const status = searchParams.get('status') || 'active'
    const visibility = searchParams.get('visibility') || undefined
    const category_id = searchParams.get('category_id') || undefined
    const search = searchParams.get('search') || undefined

    const result = await getFiles({
      page,
      limit,
      category_id,
      search,
      visibility: visibility as 'public' | 'private',
      status: status as any,
    })

    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/admin/files - Tạo metadata tài liệu sau upload
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const supabaseClient = createServerClient()

    const { data: file, error } = await supabaseClient
      .from('files')
      .insert({
        title: body.title,
        description: body.description,
        original_filename: body.original_filename,
        storage_key: body.storage_key,
        mime_type: body.mime_type,
        extension: body.extension,
        size: body.size,
        category_id: body.category_id || null,
        folder_id: body.folder_id || null,
        visibility: body.visibility || 'public',
        download_enabled: body.download_enabled !== false,
        status: 'active',
      })
      .select()
      .single()

    if (error) throw error

    // Tạo phiên bản đầu tiên
    const { data: version, error: verError } = await supabaseClient
      .from('file_versions')
      .insert({
        file_id: file.id,
        version_number: 1,
        storage_key: body.storage_key,
        filename: body.original_filename,
        mime_type: body.mime_type,
        size: body.size,
        change_note: body.change_note || 'Phiên bản đầu tiên',
        created_by: admin.id,
      })
      .select()
      .single()

    if (verError) throw verError

    // Cập nhật current_version_id
    await supabaseClient
      .from('files')
      .update({ current_version_id: version.id })
      .eq('id', file.id)

    // Ghi log hoạt động
    await createActivityLog({
      admin_id: admin.id,
      action: 'upload',
      target_type: 'file',
      target_id: file.id,
      metadata: { title: body.title, size: body.size },
    })

    return NextResponse.json({ file, version }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
