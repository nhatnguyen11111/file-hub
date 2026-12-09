import { NextRequest, NextResponse } from 'next/server'
import { createServerClient, getAdminFromRequest } from '@/lib/supabase'
import { getFolders, createFolder, createActivityLog } from '@/services/file.service'
import { createFolderSchema } from '@/validations'

async function getAdmin(request: NextRequest) {
  const { admin } = await getAdminFromRequest(request)
  return admin
}

// GET /api/admin/folders
export async function GET(request: NextRequest) {
  try {
    const admin = await getAdmin(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const category_id = searchParams.get('category_id') || undefined
    const parent_id = searchParams.get('parent_id') || undefined

    const folders = await getFolders(category_id, parent_id)
    return NextResponse.json(folders)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST /api/admin/folders
export async function POST(request: NextRequest) {
  try {
    const { admin, supabase } = await getAdminFromRequest(request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validated = createFolderSchema.parse(body)

    const { data: folder, error } = await supabase
      .from('folders')
      .insert({
        name: validated.name,
        slug: validated.slug,
        description: validated.description || null,
        parent_id: validated.parent_id || null,
        category_id: validated.category_id || null,
      })
      .select()
      .single()

    if (error) throw error

    try {
      await supabase.from('activity_logs').insert({
        admin_id: admin.id,
        action: 'create_folder',
        target_type: 'folder',
        target_id: folder.id,
        metadata: { name: folder.name },
      })
    } catch {
      // Ignore log error
    }

    return NextResponse.json(folder, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
