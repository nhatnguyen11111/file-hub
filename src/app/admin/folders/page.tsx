'use client'

import { useState, useEffect } from 'react'
import { Layers, Search, Plus, Edit, Trash2, ChevronRight } from 'lucide-react'
import Link from 'next/link'

interface FolderItem {
  id: string
  name: string
  slug: string
  description?: string | null
  parent_id?: string | null
  category_id?: string | null
  created_at: string
  updated_at: string
  parent?: { name: string }
  category?: { name: string }
}

export default function AdminFoldersPage() {
  const [folders, setFolders] = useState<FolderItem[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FolderItem | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    parent_id: '' as string | null,
    category_id: '' as string | null,
  })

  useEffect(() => {
    loadFolders()
  }, [])

  async function loadFolders() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/folders')
      const data = await res.json()
      setFolders(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function saveFolder(e: React.FormEvent) {
    e.preventDefault()
    try {
      const res = await fetch('/api/admin/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          parent_id: formData.parent_id || null,
          category_id: formData.category_id || null,
        }),
      })
      if (res.ok) {
        setFormOpen(false)
        setEditing(null)
        loadFolders()
      }
    } catch (err) {
      console.error(err)
    }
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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Quản lý thư mục</h1>
            <p className="text-muted-foreground">Tổ chức tài liệu theo thư mục nhiều cấp</p>
          </div>
          <button
            onClick={() => { setEditing(null); setFormData({ name: '', slug: '', description: '', parent_id: null, category_id: null }); setFormOpen(true) }}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            <Plus className="w-4 h-4" /> Thêm thư mục
          </button>
        </div>

        {/* Form */}
        {formOpen && (
          <div className="bg-card rounded-xl border border-border p-6 mb-6 shadow-sm">
            <h3 className="text-lg font-bold text-foreground mb-4">
              {editing ? 'Chỉnh sửa thư mục' : 'Thêm thư mục mới'}
            </h3>
            <form onSubmit={saveFolder} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1">Tên thư mục *</label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                  required
                />
              </div>
              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1">Slug (đường dẫn)</label>
                <input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                  placeholder="thu-muc-van-ban"
                />
              </div>
              <div className="col-span-3">
                <label className="block text-sm font-medium text-foreground mb-1">Mô tả</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="col-span-3 flex gap-2">
                <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-white font-medium hover:bg-blue-600 transition-colors">
                  {editing ? 'Cập nhật' : 'Tạo mới'}
                </button>
                <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 rounded-lg border border-border text-muted-foreground hover:bg-secondary transition-colors">
                  Hủy
                </button>
              </div>
            </form>
          </div>
        )}

        {/* List */}
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Tên thư mục</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Slug</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Thư mục cha</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Danh mục</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Ngày tạo</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {folders.map((folder) => (
                  <tr key={folder.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">{folder.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{folder.slug}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{folder.parent?.name || 'Root'}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{folder.category?.name || 'Không'}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(folder.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <button
                        onClick={() => {
                          setEditing(folder)
                          setFormData({
                            name: folder.name,
                            slug: folder.slug,
                            description: folder.description || '',
                            parent_id: folder.parent_id || null,
                            category_id: folder.category_id || null,
                          })
                          setFormOpen(true)
                        }}
                        className="text-blue-600 hover:underline"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {folders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                      Chưa có thư mục nào.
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
