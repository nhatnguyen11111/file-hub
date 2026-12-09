'use client'

import { useState, useEffect } from 'react'
import { History, Search, RefreshCw, ChevronLeft, Download, Clock, Edit, Trash2 } from 'lucide-react'
import Link from 'next/link'

interface FileVersion {
  id: string
  file_id: string
  version_number: number
  storage_key: string
  filename: string
  mime_type: string
  size: number
  change_note?: string | null
  created_by?: string | null
  created_at: string
}

interface FileWithVersions {
  id: string
  title: string
  original_filename: string
  versions: FileVersion[]
}

export default function AdminVersionsPage() {
  const [files, setFiles] = useState<FileWithVersions[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadVersions()
  }, [search])

  async function loadVersions() {
    setLoading(true)
    try {
      // Fetch all files with versions via admin API
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      const res = await fetch(`/api/admin/files?${params}&limit=100`)
      const data = await res.json()
      const filesWithVersions: FileWithVersions[] = (data.data || []).map((f: any) => ({
        id: f.id,
        title: f.title,
        original_filename: f.original_filename,
        versions: f.file_versions || [],
      }))
      setFiles(filesWithVersions)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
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
            <h1 className="text-2xl font-bold text-foreground">Quản lý phiên bản</h1>
            <p className="text-muted-foreground">Xem và quản lý lịch sử phiên bản của tài liệu</p>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Tìm kiếm tài liệu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Files with versions */}
        <div className="space-y-6">
          {files.map((file) => (
            <div key={file.id} className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-border bg-muted/50 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-foreground">{file.title}</h3>
                  <p className="text-sm text-muted-foreground">{file.original_filename}</p>
                </div>
                <span className="text-xs font-medium px-2 py-1 rounded bg-primary/10 text-primary">
                  {file.versions.length} phiên bản
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Phiên bản</th>
                      <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Tên file</th>
                      <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Kích thước</th>
                      <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Ngày tạo</th>
                      <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Ghi chú</th>
                      <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Hành động</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...file.versions].sort((a, b) => b.version_number - a.version_number).map((v) => (
                      <tr key={v.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                        <td className="px-6 py-4">
                          <span className={`text-sm font-medium ${v.version_number === 1 ? 'text-muted-foreground' : 'text-primary'}`}>
                            v{v.version_number}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-foreground">{v.filename}</td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">{formatSize(v.size)}</td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">
                          {new Date(v.created_at).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">{v.change_note || '-'}</td>
                        <td className="px-6 py-4 text-sm">
                          <div className="flex items-center gap-2">
                            <a
                              href={`/api/public/downloads/${file.id}?version_id=${v.id}`}
                              className="text-blue-600 hover:underline"
                            >
                              <Download className="w-4 h-4" /> Tải
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          {files.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              <History className="w-8 h-8 mx-auto mb-3 opacity-50" />
              <p>Không tìm thấy tài liệu nào có phiên bản.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
