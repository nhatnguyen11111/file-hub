import { getPublicFiles, getCategories } from '@/services/file.service'
import { FileCard } from '@/components/public/file-card'
import { ViewModeToggle } from '@/components/ui/view-mode-toggle'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Danh sách tài liệu - FILE HUB',
  description: 'Duyệt và tải xuống các tài liệu công khai',
}

export default async function FilesPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const category = searchParams.category as string | undefined
  const page = parseInt(searchParams.page as string) || 1

  let filesResult = {
    data: [] as Awaited<ReturnType<typeof getPublicFiles>>['data'],
    meta: { page, limit: 20, total: 0, total_pages: 0, has_next: false, has_prev: false },
  }
  let categories: Awaited<ReturnType<typeof getCategories>> = []
  let dbError: string | null = null

  try {
    ;[filesResult, categories] = await Promise.all([
      getPublicFiles({ page, category_id: category }),
      getCategories(),
    ])
  } catch (err: any) {
    dbError = err?.message || 'Không thể kết nối Supabase. Vui lòng kiểm tra cấu hình trong .env.local.'
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {dbError && (
          <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Lỗi kết nối Supabase:</strong> {dbError}
          </div>
        )}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar - Filters */}
          <aside className="lg:w-1/4 flex-shrink-0">
            <div className="p-6 rounded-xl bg-card border border-border shadow-sm">
              <h3 className="text-lg font-bold text-foreground mb-6">Lọc danh mục</h3>
              <div className="space-y-2">
                <a
                  href="/files"
                  className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                    !category ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  Tất cả danh mục
                </a>
                {categories.map((cat) => (
                  <a
                    key={cat.id}
                    href={`/files?category=${cat.id}`}
                    className={`block w-full text-left px-3 py-2 rounded-lg transition-colors ${
                      category === cat.id ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-secondary'
                    }`}
                  >
                    {cat.name}
                  </a>
                ))}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  {category ? categories.find((c) => c.id === category)?.name || 'Danh mục' : 'Tất cả tài liệu'}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {filesResult.meta.total} tài liệu
                </p>
              </div>
              <ViewModeToggle />
            </div>

            <div className="space-y-4">
              {filesResult.data.map((file) => (
                <FileCard key={file.id} file={file} />
              ))}

              {filesResult.data.length === 0 && (
                <div className="py-12 text-center">
                  <p className="text-muted-foreground">Không tìm thấy tài liệu nào.</p>
                </div>
              )}
            </div>

            {/* Pagination */}
            {filesResult.meta.total_pages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button
                  disabled={!filesResult.meta.has_prev}
                  className="px-4 py-2 rounded-lg border border-border disabled:opacity-50 hover:bg-secondary"
                >
                  Trang trước
                </button>
                <span className="px-4 py-2 text-sm text-muted-foreground">
                  Trang {filesResult.meta.page} / {filesResult.meta.total_pages}
                </span>
                <button
                  disabled={!filesResult.meta.has_next}
                  className="px-4 py-2 rounded-lg border border-border disabled:opacity-50 hover:bg-secondary"
                >
                  Trang sau
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

function Header() {
  return (
    <header className="sticky top-0 z-50 bg-background/80 backdrop-blur border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold">
              FH
            </div>
            <span className="text-xl font-bold text-foreground">FILE HUB</span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <a href="/" className="text-sm font-medium text-foreground hover:text-primary">Trang chủ</a>
            <a href="/files" className="text-sm font-medium text-primary">Tài liệu</a>
            <a href="/admin/login" className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">Đăng nhập Admin</a>
          </nav>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t border-border bg-muted py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-sm text-muted-foreground text-center">
          © 2026 FILE HUB - Hệ thống quản lý và chia sẻ tài liệu trực tuyến.
        </p>
      </div>
    </footer>
  )
}
