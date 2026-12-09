import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Lỗi xác thực - FILE HUB',
}

export default function AuthCallbackPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-foreground">Đang xử lý xác thực...</h1>
        <p className="text-muted-foreground mt-2">Vui lòng đợi trong giây lát</p>
      </div>
    </div>
  )
}
