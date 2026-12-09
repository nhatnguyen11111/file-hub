import { NextRequest, NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/supabase'

// GET /api/admin/activity-logs
export async function GET(request: NextRequest) {
  try {
    const { admin, supabase: supabaseClient } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')

    const { data, error } = await supabaseClient
      .from('activity_logs')
      .select('*, admins (email)')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error

    const logs = (data || []).map((log: any) => ({
      ...log,
      admin_email: log.admins?.email || null,
    }))

    return NextResponse.json(logs)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
