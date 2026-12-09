import { NextRequest, NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/supabase'

// DELETE /api/admin/files/[id]/purge - Xóa vĩnh viễn tài liệu
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { admin, supabase } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: file } = await supabase
      .from('files')
      .select('storage_key, title')
      .eq('id', params.id)
      .single()

    if (file?.storage_key) {
      await supabase.storage.from('files').remove([file.storage_key])
    }

    const { error } = await supabase
      .from('files')
      .delete()
      .eq('id', params.id)

    if (error) throw error

    try {
      await supabase.from('activity_logs').insert({
        admin_id: admin.id,
        action: 'delete',
        target_type: 'file',
        target_id: params.id,
        metadata: { permanent: true, title: file?.title },
      })
    } catch {
      // Ignore log error
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
