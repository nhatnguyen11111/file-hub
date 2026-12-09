'use client'

import { useState } from 'react'
import { Download, Lock, X, Loader2 } from 'lucide-react'

interface DownloadButtonProps {
  fileId: string
  folderProtected?: boolean
  folderName?: string
  className?: string
  label?: string
}

export function DownloadButton({
  fileId,
  folderProtected = false,
  folderName,
  className = 'inline-flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors',
  label = 'Tải xuống',
}: DownloadButtonProps) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!folderProtected) {
    return (
      <a href={`/api/public/downloads/${fileId}`} className={className}>
        <Download className="w-4 h-4" />
        {label}
      </a>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim()) {
      setError('Vui lòng nhập mật khẩu')
      return
    }
    setLoading(true)
    setError('')

    try {
      const res = await fetch(`/api/public/downloads/${fileId}?format=json`, {
        headers: { 'x-folder-password': password },
      })
      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Mật khẩu không đúng')
        setLoading(false)
        return
      }

      setOpen(false)
      setPassword('')
      setLoading(false)
      window.location.href = data.downloadUrl
    } catch {
      setError('Lỗi kết nối, vui lòng thử lại')
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError('')
          setPassword('')
          setOpen(true)
        }}
        className={className}
      >
        <Lock className="w-4 h-4" />
        {label}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Nhập mật khẩu thư mục</h3>
                  <p className="text-xs text-muted-foreground">
                    {folderName
                      ? `Thư mục "${folderName}" được bảo vệ bằng mật khẩu.`
                      : 'Tài liệu này thuộc thư mục có mật khẩu.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu để tải xuống..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border text-sm text-muted-foreground hover:bg-secondary transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-60 transition-colors"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {loading ? 'Đang kiểm tra...' : 'Xác nhận & Tải xuống'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
