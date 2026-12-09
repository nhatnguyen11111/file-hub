import { NextRequest, NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/supabase'

const ALLOWED_EXTS = [
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'txt',
  'jpg', 'jpeg', 'png', 'webp', 'svg', 'zip', 'rar', '7z',
]
const MAX_SIZE = 100 * 1024 * 1024 // 100MB

// POST /api/admin/files/upload - Lưu metadata sau khi upload trực tiếp lên Supabase Storage (hoặc nhận FormData nhỏ)
export async function POST(request: NextRequest) {
  try {
    const { admin, supabase: supabaseClient } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const contentType = request.headers.get('content-type') || ''

    let title: string
    let description: string
    let originalFilename: string
    let storageKey: string
    let mimeType: string
    let ext: string
    let size: number
    let categoryId: string | null
    let folderId: string | null
    let visibility: string
    let downloadEnabled: boolean

    if (contentType.includes('application/json')) {
      const body = await request.json()
      originalFilename = String(body.original_filename || '').trim()
      storageKey = String(body.storage_key || '').trim()
      size = Number(body.size) || 0
      mimeType = String(body.mime_type || 'application/octet-stream')
      title = String(body.title || originalFilename).trim()
      description = String(body.description || '')
      categoryId = body.category_id || null
      folderId = body.folder_id || null
      visibility = body.visibility === 'private' ? 'private' : 'public'
      downloadEnabled = body.download_enabled !== false
      ext = (originalFilename.split('.').pop() || '').toLowerCase()

      if (!storageKey || !originalFilename) {
        return NextResponse.json({ error: 'Thiếu thông tin file đã upload' }, { status: 400 })
      }
      if (size > MAX_SIZE) {
        return NextResponse.json({ error: 'File quá lớn (tối đa 100MB)' }, { status: 400 })
      }
      if (!ext || !ALLOWED_EXTS.includes(ext)) {
        return NextResponse.json({ error: 'Định dạng file không được hỗ trợ' }, { status: 400 })
      }
    } else {
      const formData = await request.formData()
      const file = formData.get('file') as File
      if (!file) {
        return NextResponse.json({ error: 'Không có file được chọn' }, { status: 400 })
      }
      if (file.size > MAX_SIZE) {
        return NextResponse.json({ error: 'File quá lớn (tối đa 100MB)' }, { status: 400 })
      }

      ext = file.name.split('.').pop()?.toLowerCase() || ''
      if (!ext || !ALLOWED_EXTS.includes(ext)) {
        return NextResponse.json({ error: 'Định dạng file không được hỗ trợ' }, { status: 400 })
      }

      const timestamp = Date.now()
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      storageKey = `uploads/${timestamp}/${safeFileName}`
      originalFilename = file.name
      mimeType = file.type || 'application/octet-stream'
      size = file.size
      title = (formData.get('title') as string) || file.name
      description = (formData.get('description') as string) || ''
      categoryId = (formData.get('category_id') as string) || null
      folderId = (formData.get('folder_id') as string) || null
      visibility = (formData.get('visibility') as string) || 'public'
      downloadEnabled = formData.get('download_enabled') !== 'false'

      const fileBuffer = Buffer.from(await file.arrayBuffer())
      const { error: uploadError } = await supabaseClient.storage
        .from('files')
        .upload(storageKey, fileBuffer, {
          contentType: mimeType,
          cacheControl: '3600',
          upsert: false,
        })

      if (uploadError) throw uploadError
    }

    // Insert file metadata
    const { data: fileData, error: fileError } = await supabaseClient
      .from('files')
      .insert({
        title,
        description,
        original_filename: originalFilename,
        storage_key: storageKey,
        mime_type: mimeType,
        extension: ext,
        size,
        category_id: categoryId,
        folder_id: folderId,
        visibility,
        download_enabled: downloadEnabled,
        status: 'active',
      })
      .select()
      .single()

    if (fileError) throw fileError

    // Create first version
    const { data: version, error: verError } = await supabaseClient
      .from('file_versions')
      .insert({
        file_id: fileData.id,
        version_number: 1,
        storage_key: storageKey,
        filename: originalFilename,
        mime_type: mimeType,
        size,
        change_note: 'Phiên bản đầu tiên',
        created_by: admin.id,
      })
      .select()
      .single()

    if (verError) throw verError

    // Update current_version_id
    await supabaseClient
      .from('files')
      .update({ current_version_id: version.id })
      .eq('id', fileData.id)

    // Log activity
    try {
      await supabaseClient.from('activity_logs').insert({
        admin_id: admin.id,
        action: 'upload',
        target_type: 'file',
        target_id: fileData.id,
        metadata: { title, size, storage_key: storageKey },
      })
    } catch {
      // Ignore activity log failure
    }

    return NextResponse.json({ file: fileData, version }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
