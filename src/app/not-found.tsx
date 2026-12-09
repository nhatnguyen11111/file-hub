import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Không tìm thấy trang - FILE HUB',
}

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-foreground">404</h1>
        <p className="text-xl text-muted-foreground mt-4">Trang không tồn tại</p>
        <a
          href="/"
          className="mt-6 inline-block px-6 py-3 rounded-xl bg-primary text-white font-medium hover:bg-blue-600 transition-colors"
        >
          Về trang chủ
        </a>
      </div>
    </div>
  )
}
