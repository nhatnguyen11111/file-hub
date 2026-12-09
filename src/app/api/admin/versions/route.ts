import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, getAdminFromRequest } from '@/lib/supabase'
import { createActivityLog, incrementDownloadCount } from '@/services/file.service'

async function getAdmin(request: NextRequest) {
  const { admin } = await getAdminFromRequest(request)
  return admin
}

// GET /api/admin/versions/[fileId] - Lấy lịch sử phiên bản
export async function GET(
  request: NextRequest,
  { params }: { params: { fileId: string } }
) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const supabaseClient = createServerClient()
    const { data, error } = await supabaseClient
      .from('file_versions')
      .select('*')
      .eq('file_id', params.fileId)
      .order('version_number', { ascending: false })

    if (error) throw error
    return NextResponse.json(data || [])
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/admin/versions - Tạo phiên bản mới (thay thế file)
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { fileId, storageKey, filename, mimeType, size, changeNote } = body

    const supabaseClient = createServerClient()

    // Lấy phiên bản hiện tại cao nhất
    const { data: versions } = await supabaseClient
      .from('file_versions')
      .select('version_number')
      .eq('file_id', fileId)
      .order('version_number', { ascending: false })
      .limit(1)

    const nextVersion = (versions && versions.length > 0 ? versions[0].version_number : 0) + 1

    // Tạo phiên bản mới
    const { data: newVersion, error: verError } = await supabaseClient
      .from('file_versions')
      .insert({
        file_id: fileId,
        version_number: nextVersion,
        storage_key: storageKey,
        filename,
        mime_type: mimeType,
        size,
        change_note: changeNote || `Cập nhật phiên bản ${nextVersion}`,
        created_by: admin.id,
      })
      .select()
      .single()

    if (verError) throw verError

    // Cập nhật file hiện tại
    const { data: updatedFile, error: fileError } = await supabaseClient
      .from('files')
      .update({
        storage_key: storageKey,
        mime_type: mimeType,
        extension: filename.split('.').pop() || '',
        size,
        current_version_id: newVersion.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', fileId)
      .select()
      .single()

    if (fileError) throw fileError

    await createActivityLog({
      admin_id: admin.id,
      action: 'update_version',
      target_type: 'version',
      target_id: newVersion.id,
      metadata: { file_id: fileId, version_number: nextVersion },
    })

    return NextResponse.json({ file: updatedFile, version: newVersion }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
