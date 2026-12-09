import Link from 'next/link'
import { getPublicFiles, getCategories } from '@/services/file.service'
import { FileCard } from '@/components/public/file-card'
import { BrandLogo } from '@/components/ui/brand-logo'
import { Search } from 'lucide-react'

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
  const search = (searchParams.search as string | undefined)?.trim() || undefined
  const page = parseInt(searchParams.page as string) || 1

  let filesResult = {
    data: [] as Awaited<ReturnType<typeof getPublicFiles>>['data'],
    meta: { page, limit: 20, total: 0, total_pages: 0, has_next: false, has_prev: false },
  }
  let categories: Awaited<ReturnType<typeof getCategories>> = []
  let dbError: string | null = null

  try {
    ;[filesResult, categories] = await Promise.all([
      getPublicFiles({ page, category_id: category, search }),
      getCategories(),
    ])
  } catch (err: any) {
    dbError = err?.message || 'Không thể kết nối Supabase. Vui lòng kiểm tra cấu hình trong .env.local.'
  }

  const buildPageUrl = (targetPage: number) => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (search) params.set('search', search)
    if (targetPage > 1) params.set('page', String(targetPage))
    const qs = params.toString()
    return qs ? `/files?${qs}` : '/files'
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {dbError && (
          <div className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Lỗi kết nối Supabase:</strong> {dbError}
          </div>
        )}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar - Filters */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="p-5 rounded-xl bg-card border border-border shadow-sm">
              <h3 className="text-base font-bold text-foreground mb-4">Lọc danh mục</h3>
              <div className="space-y-1.5">
                <Link
                  href={search ? `/files?search=${encodeURIComponent(search)}` : '/files'}
                  className={`block w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    !category ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  Tất cả danh mục
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={
                      search
                        ? `/files?category=${cat.id}&search=${encodeURIComponent(search)}`
                        : `/files?category=${cat.id}`
                    }
                    className={`block w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      category === cat.id
                        ? 'bg-primary text-white'
                        : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                    }`}
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  {category ? categories.find((c) => c.id === category)?.name || 'Danh mục' : 'Tất cả tài liệu'}
                </h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {filesResult.meta.total} tài liệu{search ? ` cho "${search}"` : ''}
                </p>
              </div>

              {/* Search Bar */}
              <form action="/files" method="get" className="relative w-full sm:w-72">
                {category && <input type="hidden" name="category" value={category} />}
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  name="search"
                  defaultValue={search || ''}
                  placeholder="Tìm kiếm tài liệu..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </form>
            </div>

            <div className="space-y-4">
              {filesResult.data.map((file) => (
                <FileCard key={file.id} file={file} />
              ))}

              {filesResult.data.length === 0 && (
                <div className="py-16 rounded-xl border border-dashed border-border bg-card/50 text-center">
                  <p className="text-muted-foreground">Không tìm thấy tài liệu nào.</p>
                </div>
              )}
            </div>

            {/* Pagination */}
            {filesResult.meta.total_pages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                {filesResult.meta.has_prev ? (
                  <a
                    href={buildPageUrl(page - 1)}
                    className="px-4 py-2 text-sm rounded-lg border border-border hover:bg-secondary transition-colors"
                  >
                    Trang trước
                  </a>
                ) : (
                  <span className="px-4 py-2 text-sm rounded-lg border border-border opacity-50">
                    Trang trước
                  </span>
                )}
                <span className="px-4 py-2 text-sm text-muted-foreground">
                  Trang {filesResult.meta.page} / {filesResult.meta.total_pages}
                </span>
                {filesResult.meta.has_next ? (
                  <a
                    href={buildPageUrl(page + 1)}
                    className="px-4 py-2 text-sm rounded-lg border border-border hover:bg-secondary transition-colors"
                  >
                    Trang sau
                  </a>
                ) : (
                  <span className="px-4 py-2 text-sm rounded-lg border border-border opacity-50">
                    Trang sau
                  </span>
                )}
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
    <header className="sticky top-0 z-50 bg-background/90 backdrop-blur border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <a href="/files" className="flex items-center">
            <BrandLogo size="md" />
          </a>
          <nav className="flex items-center gap-4 sm:gap-6">
            <a href="/files" className="hidden sm:inline-block text-sm font-medium text-primary">
              Tài liệu
            </a>
            <a
              href="/admin/login"
              className="bg-primary text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-blue-600 transition-colors"
            >
              Đăng nhập Admin
            </a>
          </nav>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="border-t border-border bg-muted/60 py-6 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-sm text-muted-foreground text-center">
          © 2026 FILEHUB - Hệ thống quản lý và chia sẻ tài liệu trực tuyến.
        </p>
      </div>
    </footer>
  )
}
