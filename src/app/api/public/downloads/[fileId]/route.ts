import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// GET /api/public/downloads/[fileId] - Redirect nhanh tới CDN URL để đạt tốc độ tải tối đa
export async function GET(
  request: NextRequest,
  { params }: { params: { fileId: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const versionId = searchParams.get('version_id') || undefined
    const isJson = searchParams.get('format') === 'json'
    const isInline = searchParams.get('inline') === '1'

    const supabaseClient = createServerClient()

    // Chỉ lấy đúng các cột cần thiết (tránh join file_versions khi không cần)
    const selectCols = versionId
      ? 'id, storage_key, original_filename, current_version_id, download_enabled, file_versions (id, storage_key, filename)'
      : 'id, storage_key, original_filename, current_version_id, download_enabled'

    const { data: file, error } = await supabaseClient
      .from('files')
      .select(selectCols)
      .eq('id', params.fileId)
      .eq('visibility', 'public')
      .eq('status', 'active')
      .single()

    if (error || !file) {
      return NextResponse.json({ error: 'Không tìm thấy tài liệu hoặc tài liệu không công khai' }, { status: 404 })
    }

    const fileRecord = file as any
    if (fileRecord.download_enabled === false) {
      return NextResponse.json({ error: 'Tài liệu này không cho phép tải xuống' }, { status: 403 })
    }

    let targetVersion = fileRecord.current_version_id
    let storageKey = fileRecord.storage_key
    let fileName = fileRecord.original_filename

    if (versionId) {
      const version = fileRecord.file_versions?.find((v: any) => v.id === versionId)
      if (!version) {
        return NextResponse.json({ error: 'Phiên bản không tồn tại' }, { status: 404 })
      }
      targetVersion = version.id
      storageKey = version.storage_key
      fileName = version.filename || fileName
    }

    // Dùng Public CDN URL trực tiếp (Cloudflare Edge, không tốn thêm 1 vòng gọi createSignedUrl)
    const { data: publicUrlData } = supabaseClient.storage
      .from('files')
      .getPublicUrl(storageKey, isInline ? undefined : { download: fileName })

    const downloadUrl = publicUrlData.publicUrl

    // Chạy song song ghi log + tăng lượt tải (không chặn tuần tự)
    await Promise.allSettled([
      supabaseClient.from('download_logs').insert({
        file_id: params.fileId,
        version_id: targetVersion,
        status: 'success',
        anonymous_session_id: searchParams.get('session_id') || null,
      }),
      supabaseClient.rpc('increment_download_count', { file_id: params.fileId }),
    ])

    if (isJson) {
      return NextResponse.json({ downloadUrl, fileName })
    }

    return NextResponse.redirect(downloadUrl, { status: 302 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
