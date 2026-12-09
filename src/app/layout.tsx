import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'FILE HUB - Hệ thống quản lý và chia sẻ tài liệu',
  description: 'FILE HUB - Nền tảng quản lý, lưu trữ và chia sẻ tài liệu trực tuyến chuyên nghiệp',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="vi">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
