import { NextRequest, NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/supabase'

// POST /api/admin/files/upload - Upload file lên Cloudflare R2 via Supabase Storage
export async function POST(request: NextRequest) {
  try {
    const { admin, supabase: supabaseClient } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const title = formData.get('title') as string || file.name
    const description = formData.get('description') as string || ''
    const category_id = formData.get('category_id') as string || null
    const folder_id = formData.get('folder_id') as string || null
    const visibility = formData.get('visibility') as string || 'public'
    const download_enabled = formData.get('download_enabled') === 'true'

    if (!file) {
      return NextResponse.json({ error: 'Không có file được chọn' }, { status: 400 })
    }

    // Validate file size (max 100MB)
    const maxSize = 100 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File quá lớn (tối đa 100MB)' }, { status: 400 })
    }

    // Validate extension
    const ext = file.name.split('.').pop()?.toLowerCase()
    const allowedExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'txt', 'jpg', 'jpeg', 'png', 'webp', 'svg', 'zip', 'rar', '7z']
    if (!ext || !allowedExts.includes(ext)) {
      return NextResponse.json({ error: 'Định dạng file không được hỗ trợ' }, { status: 400 })
    }

    // Generate storage key with folder structure
    const timestamp = Date.now()
    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const storageKey = `uploads/${timestamp}/${safeFileName}`

    // Get MIME type
    const mimeType = file.type || 'application/octet-stream'
    const fileBuffer = Buffer.from(await file.arrayBuffer())

    // Upload to Supabase Storage (backed by Cloudflare R2)
    const { error: uploadError } = await supabaseClient.storage
      .from('files')
      .upload(storageKey, fileBuffer, {
        contentType: mimeType,
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) throw uploadError

    // Insert file metadata
    const { data: fileData, error: fileError } = await supabaseClient
      .from('files')
      .insert({
        title,
        description,
        original_filename: file.name,
        storage_key: storageKey,
        mime_type: mimeType,
        extension: ext,
        size: file.size,
        category_id: category_id || null,
        folder_id: folder_id || null,
        visibility,
        download_enabled,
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
        filename: file.name,
        mime_type: mimeType,
        size: file.size,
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
        metadata: { title, size: file.size, storage_key: storageKey },
      })
    } catch {
      // Ignore activity log failure
    }

    return NextResponse.json({ file: fileData, version }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
