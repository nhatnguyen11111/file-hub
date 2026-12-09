import { supabase, createServerClient } from '@/lib/supabase'
import { 
  FileItem, Category, Folder, FileVersion, ActivityLog, DownloadLog, 
  PaginatedResponse, PaginationMeta, FileStats 
} from '@/types'

// ============================================
// FILE SERVICES
// ============================================

export async function getFiles({
  page = 1,
  limit = 20,
  category_id,
  folder_id,
  search,
  visibility = 'public',
  status = 'active',
  sort_by = 'created_at',
  sort_order = 'desc',
}: {
  page?: number
  limit?: number
  category_id?: string
  folder_id?: string
  search?: string
  visibility?: 'public' | 'private'
  status?: 'active' | 'archived' | 'deleted'
  sort_by?: string
  sort_order?: 'asc' | 'desc'
} = {}): Promise<PaginatedResponse<FileItem>> {
  const supabaseClient = createServerClient()
  const from = (page - 1) * limit
  const to = from + limit - 1

  let query = supabaseClient
    .from('files')
    .select(`
      id, title, description, original_filename, storage_key, mime_type, extension, size,
      category_id, folder_id, current_version_id, visibility, download_enabled, download_count,
      status, deleted_at, created_at, updated_at,
      categories (id, name, slug, icon, color),
      folders (*)
    `, { count: 'exact' })
    .eq('status', status)

  if (visibility === 'public') {
    query = query.eq('visibility', 'public')
  }

  if (category_id) {
    query = query.eq('category_id', category_id)
  }

  if (folder_id) {
    query = query.eq('folder_id', folder_id)
  }

  if (search) {
    query = query.ilike('title', `%${search}%`)
  }

  query = query.order(sort_by, { ascending: sort_order === 'asc' })
    .range(from, to)

  const { data, error, count } = await query

  if (error) throw error

  return {
    data: (data || []).map(transformFile),
    meta: {
      page,
      limit,
      total: count || 0,
      total_pages: Math.ceil((count || 0) / limit),
      has_next: page < Math.ceil((count || 0) / limit),
      has_prev: page > 1,
    },
  }
}

export async function getFileById(id: string): Promise<FileItem | null> {
  const supabaseClient = createServerClient()

  const { data, error } = await supabaseClient
    .from('files')
    .select(`
      *,
      categories (id, name, slug, icon, color),
      folders (*),
      file_versions (*)
    `)
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    throw error
  }

  return transformFile(data)
}

export async function getFileBySlug(slug: string): Promise<FileItem | null> {
  // slug-based lookup would need a slug column; using title match for now
  const supabaseClient = createServerClient()

  const { data, error } = await supabaseClient
    .from('files')
    .select(`
      *,
      categories (id, name, slug, icon, color),
      folders (*),
      file_versions (*)
    `)
    .ilike('title', slug.replace(/-/g, ' '))
    .eq('status', 'active')
    .eq('visibility', 'public')
    .maybeSingle()

  if (error) return null
  return data ? transformFile(data) : null
}

export async function getPublicFiles({
  page = 1,
  limit = 20,
  category_id,
  search,
}: {
  page?: number
  limit?: number
  category_id?: string
  search?: string
} = {}): Promise<PaginatedResponse<FileItem>> {
  return getFiles({ page, limit, category_id, search, visibility: 'public', status: 'active' })
}

export async function getRecentFiles(limit = 10): Promise<FileItem[]> {
  const supabaseClient = createServerClient()

  const { data, error } = await supabaseClient
    .from('files')
    .select(`
      *,
      categories (id, name, slug, icon, color)
    `)
    .eq('visibility', 'public')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []).map(transformFile)
}

export async function getPopularFiles(limit = 10): Promise<FileItem[]> {
  const supabaseClient = createServerClient()

  const { data, error } = await supabaseClient
    .from('files')
    .select(`
      *,
      categories (id, name, slug, icon, color)
    `)
    .eq('visibility', 'public')
    .eq('status', 'active')
    .order('download_count', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []).map(transformFile)
}

export async function getFileStats(): Promise<FileStats> {
  const supabaseClient = createServerClient()

  const [filesResult, categoriesResult, downloadsResult, recentResult] = await Promise.all([
    supabaseClient.from('files').select('id, size, download_count, extension, created_at, status', { count: 'exact' }),
    supabaseClient.from('categories').select('id', { count: 'exact' }),
    supabaseClient.from('download_logs').select('id, downloaded_at, file_id', { count: 'exact' }),
    supabaseClient.from('files')
      .select('*, categories (id, name)')
      .eq('visibility', 'public')
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const files = filesResult.data || []
  const totalDownloads = downloadsResult.count || 0
  const totalSize = files.reduce((sum, f) => sum + (f.size || 0), 0)
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const filesThisMonth = files.filter(f => new Date(f.created_at) >= monthStart).length

  // Downloads by day (last 7 days)
  const downloadsByDay = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    const dateStr = date.toISOString().split('T')[0]
    const count = (downloadsResult.data || []).filter(log => 
      log.downloaded_at.startsWith(dateStr)
    ).length
    downloadsByDay.push({ date: dateStr, count })
  }

  // Top files by download count
  const topFiles = [...files]
    .sort((a, b) => (b.download_count || 0) - (a.download_count || 0))
    .slice(0, 5)
    .map(transformFile)

  // Files by extension
  const extMap = new Map<string, { count: number; size: number }>()
  files.forEach(f => {
    const ext = f.extension || 'unknown'
    if (!extMap.has(ext)) extMap.set(ext, { count: 0, size: 0 })
    extMap.get(ext)!.count++
    extMap.get(ext)!.size += f.size || 0
  })
  const filesByExtension = Array.from(extMap.entries()).map(([extension, stats]) => ({
    extension,
    count: stats.count,
    size: stats.size,
  }))

  return {
    total_files: filesResult.count || 0,
    total_categories: categoriesResult.count || 0,
    total_size: totalSize,
    total_downloads: totalDownloads,
    files_this_month: filesThisMonth,
    recent_files: recentResult.data ? recentResult.data.map(transformFile) : [],
    recent_activity: [], // populated separately
    downloads_by_day: downloadsByDay,
    top_files: topFiles,
    files_by_extension: filesByExtension,
  }
}

export async function incrementDownloadCount(fileId: string, versionId?: string): Promise<void> {
  const supabaseClient = createServerClient()
  await supabaseClient.rpc('increment_download_count', { file_id: fileId })
}

// ============================================
// CATEGORY SERVICES
// ============================================

export async function getCategories(): Promise<Category[]> {
  const supabaseClient = createServerClient()

  const { data, error } = await supabaseClient
    .from('categories')
    .select('*')
    .eq('status', 'active')
    .order('sort_order', { ascending: true })

  if (error) throw error
  return data || []
}

export async function getAllCategories(): Promise<Category[]> {
  const supabaseClient = createServerClient()

  const { data, error } = await supabaseClient
    .from('categories')
    .select('*')
    .order('name', { ascending: true })

  if (error) throw error
  return data || []
}

export async function createCategory(data: Omit<Category, 'id' | 'created_at' | 'updated_at'>): Promise<Category> {
  const supabaseClient = createServerClient()

  const { data: result, error } = await supabaseClient
    .from('categories')
    .insert(data)
    .select()
    .single()

  if (error) throw error
  return result
}

export async function updateCategory(id: string, data: Partial<Category>): Promise<Category> {
  const supabaseClient = createServerClient()

  const { data: result, error } = await supabaseClient
    .from('categories')
    .update(data)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return result
}

export async function deleteCategory(id: string): Promise<void> {
  const supabaseClient = createServerClient()
  const { error } = await supabaseClient.from('categories').delete().eq('id', id)
  if (error) throw error
}

// ============================================
// FOLDER SERVICES
// ============================================

export async function getFolders(category_id?: string, parent_id?: string): Promise<Folder[]> {
  const supabaseClient = createServerClient()

  let query = supabaseClient.from('folders').select('*')

  if (category_id) query = query.eq('category_id', category_id)
  if (parent_id) query = query.eq('parent_id', parent_id)
  else query = query.is('parent_id', null)

  query = query.order('name', { ascending: true })

  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function createFolder(data: Omit<Folder, 'id' | 'created_at' | 'updated_at'>): Promise<Folder> {
  const supabaseClient = createServerClient()

  const { data: result, error } = await supabaseClient
    .from('folders')
    .insert(data)
    .select()
    .single()

  if (error) throw error
  return result
}

// ============================================
// ACTIVITY LOG SERVICES
// ============================================

export async function getActivityLogs(limit = 50): Promise<ActivityLog[]> {
  const supabaseClient = createServerClient()

  const { data, error } = await supabaseClient
    .from('activity_logs')
    .select('*, admins (email, full_name)')
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return (data || []).map(log => ({
    ...log,
    admin_email: log.admins?.email || null,
  }))
}

export async function createActivityLog(data: {
  admin_id?: string
  action: string
  target_type: string
  target_id: string
  metadata?: Record<string, unknown>
}): Promise<void> {
  const supabaseClient = createServerClient()
  const { error } = await supabaseClient.from('activity_logs').insert(data)
  if (error) throw error
}

// ============================================
// HELPERS
// ============================================

function transformFile(data: any): FileItem {
  return {
    id: data.id,
    title: data.title,
    description: data.description,
    original_filename: data.original_filename,
    storage_key: data.storage_key,
    mime_type: data.mime_type,
    extension: data.extension,
    size: data.size,
    category_id: data.category_id,
    folder_id: data.folder_id,
    current_version_id: data.current_version_id,
    visibility: data.visibility,
    download_enabled: data.download_enabled,
    download_count: data.download_count,
    status: data.status,
    deleted_at: data.deleted_at,
    created_at: data.created_at,
    updated_at: data.updated_at,
    versions: data.file_versions?.map((v: any) => ({
      id: v.id,
      file_id: v.file_id,
      version_number: v.version_number,
      storage_key: v.storage_key,
      filename: v.filename,
      mime_type: v.mime_type,
      size: v.size,
      change_note: v.change_note,
      created_by: v.created_by,
      created_at: v.created_at,
    })) || [],
    category: data.categories,
    folder: data.folders
      ? {
          id: data.folders.id,
          name: data.folders.name,
          slug: data.folders.slug,
          has_password: Boolean(data.folders.password_hash),
        } as any
      : null,
  }
}
