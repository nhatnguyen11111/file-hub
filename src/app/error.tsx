'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error
  reset: () => void
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center max-w-md mx-auto p-6">
        <h1 className="text-2xl font-bold text-foreground">Đã có lỗi xảy ra</h1>
        <p className="text-muted-foreground mt-2">
          {error.message || 'Lỗi không xác định'}
        </p>
        <button
          onClick={() => reset()}
          className="mt-6 px-6 py-2.5 rounded-lg bg-primary text-white font-medium hover:bg-blue-600 transition-colors"
        >
          Thử lại
        </button>
      </div>
    </div>
  )
}
