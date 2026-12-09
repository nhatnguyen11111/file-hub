import { getFileById } from '@/services/file.service'
import { CopyLinkButton } from '@/components/public/copy-link-button'
import { DownloadButton } from '@/components/public/download-button'
import { BrandLogo } from '@/components/ui/brand-logo'
import { FileText, Image, Download, Clock, Copy, Share2, ExternalLink, ChevronLeft } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Chi tiết tài liệu - FILE HUB',
}

export default async function FileDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const file = await getFileById(params.id)

  if (!file) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground">Không tìm thấy tài liệu</h1>
          <a href="/files" className="mt-4 inline-block text-primary hover:underline">Quay lại danh sách tài liệu</a>
        </div>
      </div>
    )
  }

  const ext = file.extension?.toUpperCase() || 'FILE'
  const currentVersion = file.versions?.[0]

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-8">
          <a href="/files" className="inline-flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors">
            <ChevronLeft className="w-4 h-4" /> Quay lại
          </a>
          <h1 className="text-2xl font-bold text-foreground">{file.title}</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left - Preview */}
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                  {ext}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(file.created_at).toLocaleDateString('vi-VN')} • {new Date(file.updated_at).toLocaleDateString('vi-VN')}
                </span>
              </div>

              {/* Preview Area */}
              <div className="aspect-video bg-muted rounded-lg flex items-center justify-center mb-6 border border-border">
                {ext === 'PDF' ? (
                  <div className="text-center">
                    <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground">Xem trước PDF</p>
                    <button className="mt-3 text-sm text-primary hover:underline">Mở PDF</button>
                  </div>
                ) : ext === 'JPG' || ext === 'JPEG' || ext === 'PNG' || ext === 'WEBP' || ext === 'SVG' ? (
                  <img
                    src={`/api/public/downloads/${file.id}`}
                    alt={file.title}
                    className="max-h-64 object-contain rounded"
                  />
                ) : (
                  <div className="text-center">
                    <Download className="w-16 h-16 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground">Tải xuống để xem</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <DownloadButton
                  fileId={file.id}
                  folderProtected={Boolean((file.folder as any)?.has_password)}
                  folderName={file.folder?.name}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-medium rounded-lg hover:bg-blue-600 transition-colors"
                />
                <CopyLinkButton fileId={file.id} />
              </div>
            </div>

            {/* Description */}
            {file.description && (
              <div className="mt-8">
                <h3 className="text-lg font-bold text-foreground mb-3">Mô tả</h3>
                <div className="prose prose-sm max-w-none text-muted-foreground">
                  {file.description}
                </div>
              </div>
            )}
          </div>

          {/* Right - Info */}
          <div className="lg:col-span-1">
            <div className="space-y-6">
              {/* Info Card */}
              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <h3 className="text-lg font-bold text-foreground mb-4">Thông tin tài liệu</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Tên gốc</span>
                    <span className="text-sm text-foreground truncate max-w-xs">{file.original_filename}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Định dạng</span>
                    <span className="text-sm text-foreground">{ext}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Dung lượng</span>
                    <span className="text-sm text-foreground">{formatSize(file.size)}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Danh mục</span>
                    <span className="text-sm text-foreground">{file.category?.name || 'Không phân loại'}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Thư mục</span>
                    <span className="text-sm text-foreground">{file.folder?.name || 'Không'}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Ngày tạo</span>
                    <span className="text-sm text-foreground">{new Date(file.created_at).toLocaleDateString('vi-VN')}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Cập nhật</span>
                    <span className="text-sm text-foreground">{new Date(file.updated_at).toLocaleDateString('vi-VN')}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Phiên bản</span>
                    <span className="text-sm text-foreground">{currentVersion?.version_number || 1}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-border pb-3">
                    <span className="text-sm text-muted-foreground">Lượt tải</span>
                    <span className="text-sm text-foreground font-semibold">{file.download_count}</span>
                  </div>
                  <div className="flex justify-between items-center pt-3">
                    <span className="text-sm text-muted-foreground">Trạng thái</span>
                    <span className={`text-xs font-medium px-2 py-1 rounded ${
                      file.visibility === 'public' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {file.visibility === 'public' ? 'Công khai' : 'Riêng tư'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Versions */}
              {file.versions && file.versions.length > 1 && (
                <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-foreground mb-4">Lịch sử phiên bản</h3>
                  <div className="space-y-3">
                    {file.versions.map((v) => (
                      <div key={v.id} className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/50">
                        <div>
                          <span className="text-sm font-medium text-foreground">Phiên bản {v.version_number}</span>
                          <p className="text-xs text-muted-foreground">{new Date(v.created_at).toLocaleDateString('vi-VN')}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{formatSize(v.size)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Related */}
              <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
                <h3 className="text-lg font-bold text-foreground mb-4">Tài liệu liên quan</h3>
                <p className="text-xs text-muted-foreground">Không có tài liệu liên quan.</p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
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
    <footer className="border-t border-border bg-muted py-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-sm text-muted-foreground text-center">
          © 2026 FILE HUB - Hệ thống quản lý và chia sẻ tài liệu trực tuyến.
        </p>
      </div>
    </footer>
  )
}
