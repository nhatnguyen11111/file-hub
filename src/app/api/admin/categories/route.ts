import { NextRequest, NextResponse } from 'next/server'
import { getAdminFromRequest } from '@/lib/supabase'

// GET /api/admin/categories
export async function GET(request: NextRequest) {
  try {
    const { admin, supabase } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true })

    if (error) throw error
    return NextResponse.json(data || [])
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/admin/categories
export async function POST(request: NextRequest) {
  try {
    const { admin, supabase } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const name = String(body.name || '').trim()
    if (!name) {
      return NextResponse.json({ error: 'Tên danh mục không được để trống' }, { status: 400 })
    }

    const slug =
      String(body.slug || '')
        .trim()
        .toLowerCase() ||
      name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')

    const { data, error } = await supabase
      .from('categories')
      .insert({
        name,
        slug,
        description: body.description || null,
        icon: body.icon || '📁',
        color: body.color || '#3b82f6',
        status: body.status || 'active',
        sort_order: Number(body.sort_order) || 0,
      })
      .select()
      .single()

    if (error) throw error

    try {
      await supabase.from('activity_logs').insert({
        admin_id: admin.id,
        action: 'create_category',
        target_type: 'category',
        target_id: data.id,
        metadata: { name, slug },
      })
    } catch {
      // Ignore log error
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
