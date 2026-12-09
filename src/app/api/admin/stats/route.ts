import { NextRequest, NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/supabase'

// GET /api/admin/stats - Thống kê dashboard
export async function GET(request: NextRequest) {
  try {
    const { admin, supabase: supabaseClient } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [filesResult, categoriesResult, downloadsResult] = await Promise.all([
      supabaseClient.from('files').select('id, size, download_count, created_at, status, visibility', { count: 'exact' }),
      supabaseClient.from('categories').select('id', { count: 'exact' }),
      supabaseClient.from('download_logs').select('id, downloaded_at, file_id', { count: 'exact' }),
    ])

    const files = filesResult.data || []
    const totalSize = files.reduce((sum: number, f: any) => sum + (f.size || 0), 0)
    const totalDownloads = files.reduce((sum: number, f: any) => sum + (f.download_count || 0), 0)
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const filesThisMonth = files.filter((f: any) => new Date(f.created_at) >= monthStart).length

    // Recent activity
    const { data: activity } = await supabaseClient
      .from('activity_logs')
      .select('*, admins (email)')
      .order('created_at', { ascending: false })
      .limit(10)

    return NextResponse.json({
      total_files: filesResult.count || 0,
      total_categories: categoriesResult.count || 0,
      total_size: totalSize,
      total_downloads: totalDownloads,
      files_this_month: filesThisMonth,
      recent_activity: (activity || []).map((a: any) => ({
        ...a,
        admin_email: a.admins?.email || null,
      })),
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
