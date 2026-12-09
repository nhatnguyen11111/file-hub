import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, getAdminFromRequest } from '@/lib/supabase'
import { createActivityLog } from '@/services/file.service'

async function getAdmin(request: NextRequest) {
  const { admin } = await getAdminFromRequest(request)
  return admin
}

// GET /api/admin/system-settings
export async function GET() {
  try {
    const supabaseClient = createServerClient()
    const { data, error } = await supabaseClient
      .from('system_settings')
      .select('*')
      .order('setting_key', { ascending: true })
    if (error) throw error
    return NextResponse.json(data || [])
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/admin/system-settings - Upsert setting
export async function POST(request: NextRequest) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { setting_key, setting_value } = body

    const supabaseClient = createServerClient()
    const { data, error } = await supabaseClient
      .from('system_settings')
      .upsert({ setting_key, setting_value, updated_at: new Date().toISOString() })
      .select()
      .single()

    if (error) throw error

    await createActivityLog({
      admin_id: admin.id,
      action: 'update_setting',
      target_type: 'setting',
      target_id: setting_key,
      metadata: { setting_key, setting_value },
    })

    return NextResponse.json(data, { status: 200 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
