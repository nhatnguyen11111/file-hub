import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// GET /api/public/downloads/[fileId] - Lấy presigned URL để download
export async function GET(
  request: NextRequest,
  { params }: { params: { fileId: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const versionId = searchParams.get('version_id') || undefined

    const supabaseClient = createServerClient()

    // Lấy thông tin file (chỉ public và active)
    let query = supabaseClient
      .from('files')
      .select(`
        *,
        file_versions (*)
      `)
      .eq('id', params.fileId)
      .eq('visibility', 'public')
      .eq('status', 'active')

    const { data: file, error } = await query.single()

    if (error || !file) {
      return NextResponse.json({ error: 'Không tìm thấy tài liệu hoặc tài liệu không công khai' }, { status: 404 })
    }

    // Xác định version để download
    let targetVersion = file.current_version_id
    if (versionId) {
      const version = file.file_versions?.find((v: any) => v.id === versionId)
      if (!version) {
        return NextResponse.json({ error: 'Phiên bản không tồn tại' }, { status: 404 })
      }
      targetVersion = versionId
    }

    // Tạo signed URL từ Supabase Storage (thời hạn 15 phút)
    const storageKey = file.storage_key
    const isJson = searchParams.get('format') === 'json'
    const isInline = searchParams.get('inline') === '1'
    const { data: signedUrlData, error: urlError } = await supabaseClient.storage
      .from('files')
      .createSignedUrl(storageKey, 900, isInline ? undefined : { download: file.original_filename })

    if (urlError) throw urlError

    // Ghi log tải xuống
    await supabaseClient.from('download_logs').insert({
      file_id: params.fileId,
      version_id: targetVersion,
      status: 'success',
      anonymous_session_id: searchParams.get('session_id') || null,
    })

    // Cập nhật download count
    await supabaseClient.rpc('increment_download_count', { file_id: params.fileId })

    if (isJson) {
      return NextResponse.json({ downloadUrl: signedUrlData.signedUrl, fileName: file.original_filename })
    }

    return NextResponse.redirect(signedUrlData.signedUrl)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
