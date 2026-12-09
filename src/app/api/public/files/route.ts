import { NextRequest, NextResponse } from 'next/server'
import { supabase, createServerClient } from '@/lib/supabase'
import { getFiles, getFileById, incrementDownloadCount, createActivityLog } from '@/services/file.service'
import { createCategorySchema, createFolderSchema } from '@/validations'

// GET /api/public/files - Lấy danh sách tài liệu công khai
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const category_id = searchParams.get('category_id') || undefined
    const search = searchParams.get('search') || undefined

    const result = await getFiles({
      page,
      limit,
      category_id,
      search,
      visibility: 'public',
      status: 'active',
    })

    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/public/files - Tạo mới tài liệu (chỉ admin qua middleware)
// Giữ lại cho tương lai, hiện tại upload qua admin API
export async function POST(request: NextRequest) {
  return NextResponse.json({ error: 'Phương thức không được phép' }, { status: 405 })
}
