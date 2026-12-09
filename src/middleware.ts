import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Protect admin routes
  if (pathname.startsWith('/admin')) {
    // Allow auth callback and login
    if (pathname.startsWith('/admin/auth') || pathname === '/admin/login') {
      return NextResponse.next()
    }

    const token = request.cookies.get('sb-access-token')?.value
    if (!token) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }

    const supabase = createServerClient()
    const { data: { user }, error } = await supabase.auth.getUser(token)

    if (error || !user) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }
  }

  // Protect auth callback route
  if (pathname.startsWith('/auth/callback')) {
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/auth/callback'],
}
