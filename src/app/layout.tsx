import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], display: 'swap' })
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

export const metadata: Metadata = {
  title: 'FILEHUB - Hệ thống quản lý và chia sẻ tài liệu',
  description: 'FILEHUB - Nền tảng quản lý, lưu trữ và chia sẻ tài liệu trực tuyến chuyên nghiệp',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="vi">
      <head>
        {supabaseUrl && (
          <>
            <link rel="preconnect" href={supabaseUrl} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={supabaseUrl} />
          </>
        )}
      </head>
      <body className={inter.className}>{children}</body>
    </html>
  )
}
