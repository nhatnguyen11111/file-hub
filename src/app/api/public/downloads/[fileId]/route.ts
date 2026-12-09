import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'
import { verifyFolderPassword } from '@/lib/folder-password'

// GET /api/public/downloads/[fileId] - Kiểm tra mật khẩu thư mục (nếu có) và redirect nhanh tới CDN URL
export async function GET(
  request: NextRequest,
  { params }: { params: { fileId: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const versionId = searchParams.get('version_id') || undefined
    const isJson = searchParams.get('format') === 'json'
    const isInline = searchParams.get('inline') === '1'
    const providedPassword =
      request.headers.get('x-folder-password') || searchParams.get('password') || ''

    const supabaseClient = createServerClient()

    // Chỉ lấy đúng các cột cần thiết + thông tin folder để kiểm tra mật khẩu
    const selectCols = versionId
      ? 'id, storage_key, original_filename, current_version_id, download_enabled, folders (*), file_versions (id, storage_key, filename)'
      : 'id, storage_key, original_filename, current_version_id, download_enabled, folders (*)'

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

    // Kiểm tra mật khẩu thư mục nếu thư mục có cài mật khẩu
    const folderPasswordHash = fileRecord.folders?.password_hash
    if (folderPasswordHash) {
      if (!providedPassword || !verifyFolderPassword(providedPassword, folderPasswordHash)) {
        return NextResponse.json(
          {
            error: providedPassword
              ? 'Mật khẩu thư mục không đúng'
              : 'Thư mục này được bảo vệ bằng mật khẩu',
            requiresPassword: true,
            folderName: fileRecord.folders?.name || 'Thư mục',
          },
          { status: 401 }
        )
      }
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

    // Dùng Public CDN URL trực tiếp (Cloudflare Edge)
    const { data: publicUrlData } = supabaseClient.storage
      .from('files')
      .getPublicUrl(storageKey, isInline ? undefined : { download: fileName })

    const downloadUrl = publicUrlData.publicUrl

    // Chạy song song ghi log + tăng lượt tải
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
