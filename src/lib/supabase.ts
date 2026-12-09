import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Server-side client with service role key (admin only)
import { createClient as createSupabaseServerClient } from '@supabase/supabase-js'

export function createServerClient(accessToken?: string) {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supabaseAnonKey
  return createSupabaseServerClient(supabaseUrl, serviceRoleKey, {
    global: {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      fetch: (url, options) => fetch(url, { ...options, cache: 'no-store' }),
    },
  })
}

export async function getAdminFromRequest(request: { cookies: { get(name: string): { value: string } | undefined }; headers: { get(name: string): string | null } }) {
  const cookieToken = request.cookies.get('sb-access-token')?.value
  const authHeader = request.headers.get('authorization')
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : undefined
  const token = cookieToken || bearerToken

  if (!token) return { admin: null, supabase: createServerClient() }

  const supabaseClient = createServerClient(token)
  const { data: { user }, error } = await supabaseClient.auth.getUser(token)
  if (error || !user) return { admin: null, supabase: supabaseClient }

  const { data: admin } = await supabaseClient
    .from('admins')
    .select('*')
    .eq('id', user.id)
    .single()

  return { admin: admin || null, supabase: supabaseClient }
}

// Storage bucket names
export const STORAGE_BUCKETS = {
  FILES: 'files',
} as const

// File size limits (in bytes)
export const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100 MB

// Allowed MIME types
export const ALLOWED_MIME_TYPES = [
  // Documents
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  // Images
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  // Archives
  'application/zip',
  'application/x-rar-compressed',
  'application/x-7z-compressed',
] as const

// Allowed file extensions
export const ALLOWED_EXTENSIONS = [
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'txt',
  'jpg', 'jpeg', 'png', 'webp', 'svg',
  'zip', 'rar', '7z',
] as const

export const APP_NAME = 'FILE HUB'
export const APP_DESCRIPTION = 'Hệ thống quản lý và chia sẻ tài liệu trực tuyến'
