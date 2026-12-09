'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { FileText, Search, Plus, Edit, Trash2, Download, ChevronLeft, Eye, Shield, Lock, Folder } from 'lucide-react'
import Link from 'next/link'

interface FileItem {
  id: string
  title: string
  description?: string | null
  original_filename: string
  storage_key: string
  mime_type: string
  extension: string
  size: number
  category_id?: string | null
  folder_id?: string | null
  visibility: string
  download_enabled: boolean
  download_count: number
  status: string
  created_at: string
  updated_at: string
  category?: { name: string; slug: string } | null
  folder?: { name: string } | null
}

export default function AdminFilesPage() {
  const router = useRouter()
  const [files, setFiles] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [visibilityFilter, setVisibilityFilter] = useState('all')

  useEffect(() => {
    loadFiles()
  }, [search, statusFilter, visibilityFilter])

  async function loadFiles() {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (statusFilter !== 'all') params.set('status', statusFilter)
    if (visibilityFilter !== 'all') params.set('visibility', visibilityFilter)

    try {
      const res = await fetch(`/api/admin/files?${params}`)
      const data = await res.json()
      setFiles(data.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn chuyển tài liệu vào thùng rác?')) return
    try {
      const res = await fetch(`/api/admin/files/${id}`, { method: 'DELETE' })
      if (res.ok) {
        loadFiles()
      }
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
            <h1 className="text-2xl font-bold text-foreground">Quản lý tài liệu</h1>
            <p className="text-muted-foreground">Quản lý tất cả tài liệu trong hệ thống</p>
          </div>
          <Link href="/admin/upload" className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors">
            <Plus className="w-4 h-4" /> Upload mới
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Tìm kiếm tài liệu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="archived">Đã lưu trữ</option>
            <option value="deleted">Thùng rác</option>
          </select>
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value)}
            className="px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
          >
            <option value="all">Tất cả quyền</option>
            <option value="public">Công khai</option>
            <option value="private">Riêng tư</option>
          </select>
        </div>

        {/* Files Table */}
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Tên tài liệu</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Danh mục</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Kích thước</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Quyền</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Lượt tải</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Ngày tạo</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {files.map((file) => (
                  <tr key={file.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-xs font-medium">
                          {file.extension.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{file.title}</p>
                          <p className="text-xs text-muted-foreground">{file.original_filename}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {file.category?.name || 'Không phân loại'}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {formatSize(file.size)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        file.visibility === 'public'
                          ? 'bg-green-50 text-green-700'
                          : 'bg-red-50 text-red-700'
                      }`}>
                        {file.visibility === 'public' ? 'Công khai' : 'Riêng tư'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{file.download_count}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(file.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/files/${file.id}`}
                          className="text-primary hover:underline"
                          title="Xem trước"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <a
                          href={`/api/public/downloads/${file.id}`}
                          className="text-green-600 hover:underline"
                          title="Tải xuống"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <Link
                          href={`/admin/files/${file.id}/edit`}
                          className="text-blue-600 hover:underline"
                          title="Chỉnh sửa"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => handleDelete(file.id)}
                          className="text-red-600 hover:underline"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {files.length === 0 && (
                  <tr>
                    <td colSpan="7" className="px-6 py-12 text-center text-muted-foreground">
                      Không tìm thấy tài liệu nào.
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
