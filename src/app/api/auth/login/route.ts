import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { createServerClient } from '@/lib/supabase'
import { createActivityLog } from '@/services/file.service'
import { loginSchema } from '@/validations'

// POST /api/auth/login - Đăng nhập admin
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = loginSchema.parse(body)

    const supabaseClient = createServerClient()

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 401 })
    }

    // Kiểm tra admin có trong bảng admins
    if (data.user) {
      const { data: admin } = await supabaseClient
        .from('admins')
        .select('*')
        .eq('id', data.user.id)
        .single()

      if (!admin) {
        await supabaseClient.auth.signOut()
        return NextResponse.json({ error: 'Tài khoản không có quyền truy cập quản trị' }, { status: 403 })
      }

      // Cập nhật last_login_at
      await supabaseClient
        .from('admins')
        .update({ last_login_at: new Date().toISOString() })
        .eq('id', data.user.id)

      // Ghi log hoạt động (dùng client đã đăng nhập để qua RLS)
      try {
        await supabaseClient.from('activity_logs').insert({
          admin_id: data.user.id,
          action: 'login',
          target_type: 'setting',
          target_id: 'auth',
          metadata: { email },
        })
      } catch {
        // Không chặn đăng nhập nếu ghi log lỗi
      }
    }

    const response = NextResponse.json({ user: data.user, session: data.session })
    if (data.session?.access_token) {
      response.cookies.set('sb-access-token', data.session.access_token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: data.session.expires_in || 3600,
      })
    }
    return response
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
