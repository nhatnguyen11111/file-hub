import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// GET /api/public/search - Tìm kiếm tài liệu
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const q = searchParams.get('q') || ''
    const category_id = searchParams.get('category_id') || undefined
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const from = (page - 1) * limit
    const to = from + limit - 1

    const supabaseClient = createServerClient()

    let query = supabaseClient
      .from('files')
      .select(`
        *,
        categories (id, name, slug, icon, color),
        folders (id, name, slug)
      `, { count: 'exact' })
      .eq('visibility', 'public')
      .eq('status', 'active')
      .ilike('title', `%${q}%`)

    if (category_id) {
      query = query.eq('category_id', category_id)
    }

    query = query.order('created_at', { ascending: false }).range(from, to)

    const { data, error, count } = await query

    if (error) throw error

    return NextResponse.json({
      data: data || [],
      meta: {
        page,
        limit,
        total: count || 0,
        total_pages: Math.ceil((count || 0) / limit),
        has_next: page < Math.ceil((count || 0) / limit),
        has_prev: page > 1,
      },
      query: q,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
