'use client'

import { useState, useEffect } from 'react'
import { Trash2, RefreshCw, Search, RotateCcw as Restore, Delete } from 'lucide-react'

interface TrashFile {
  id: string
  title: string
  original_filename: string
  size: number
  deleted_at: string
  category?: { name: string } | null
  folder?: { name: string } | null
}

export default function AdminTrashPage() {
  const [files, setFiles] = useState<TrashFile[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadTrash()
  }, [search])

  async function loadTrash() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      params.set('status', 'deleted')
      const res = await fetch(`/api/admin/files?${params}&limit=100`)
      const data = await res.json()
      setFiles(data.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function restoreFile(id: string) {
    if (!confirm('Khôi phục tài liệu này?')) return
    try {
      const res = await fetch(`/api/admin/files/${id}/restore`, { method: 'POST' })
      if (res.ok) loadTrash()
    } catch (err) {
      console.error(err)
    }
  }

  async function purgeFile(id: string) {
    if (!confirm('XÓA VĨNH VIỚI không thể khôi phục. Bạn có chắc?')) return
    try {
      const res = await fetch(`/api/admin/files/${id}/purge`, { method: 'DELETE' })
      if (res.ok) loadTrash()
    } catch (err) {
      console.error(err)
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Thùng rác</h1>
            <p className="text-muted-foreground">Quản lý tài liệu đã xóa (soft delete)</p>
          </div>
        </div>

        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Tìm kiếm trong thùng rác..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Tên tài liệu</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Kích thước</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Danh mục</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Ngày xóa</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {files.map((file) => (
                  <tr key={file.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Trash2 className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{file.title}</p>
                          <p className="text-xs text-muted-foreground">{file.original_filename}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{formatSize(file.size)}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{file.category?.name || 'Không'}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(file.deleted_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => restoreFile(file.id)}
                          className="text-green-600 hover:underline"
                        >
                          <Restore className="w-4 h-4" /> Khôi phục
                        </button>
                        <button
                          onClick={() => purgeFile(file.id)}
                          className="text-red-600 hover:underline"
                        >
                          <Delete className="w-4 h-4" /> Xóa vĩnh viễn
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {files.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      Thùng rác đang trống.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
