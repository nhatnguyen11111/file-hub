'use client'

import { useState, useEffect } from 'react'
import { Layers, Plus, Edit, Trash2, Lock, Unlock } from 'lucide-react'

interface FolderItem {
  id: string
  name: string
  slug: string
  description?: string | null
  parent_id?: string | null
  category_id?: string | null
  has_password?: boolean
  created_at: string
  updated_at: string
  parent?: { name: string } | null
  category?: { name: string } | null
}

export default function AdminFoldersPage() {
  const [folders, setFolders] = useState<FolderItem[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FolderItem | null>(null)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    parent_id: '' as string | null,
    category_id: '' as string | null,
    password: '',
    remove_password: false,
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
    setError('')
    try {
      const url = editing ? `/api/admin/folders/${editing.id}` : '/api/admin/folders'
      const method = editing ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug,
          description: formData.description,
          parent_id: formData.parent_id || null,
          category_id: formData.category_id || null,
          password: formData.password,
          remove_password: formData.remove_password,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Không thể lưu thư mục')
        return
      }
      setFormOpen(false)
      setEditing(null)
      loadFolders()
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lưu thư mục')
    }
  }

  async function deleteFolder(id: string) {
    if (!confirm('Bạn có chắc muốn xóa thư mục này?')) return
    setError('')
    try {
      const res = await fetch(`/api/admin/folders/${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Không thể xóa thư mục')
        return
      }
      loadFolders()
    } catch (err: any) {
      setError(err.message || 'Lỗi khi xóa thư mục')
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
            <p className="text-muted-foreground">Tổ chức tài liệu và cài đặt mật khẩu bảo vệ cho từng thư mục</p>
          </div>
          <button
            onClick={() => {
              setEditing(null)
              setError('')
              setFormData({
                name: '',
                slug: '',
                description: '',
                parent_id: null,
                category_id: null,
                password: '',
                remove_password: false,
              })
              setFormOpen(true)
            }}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            <Plus className="w-4 h-4" /> Thêm thư mục
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Form */}
        {formOpen && (
          <div className="bg-card rounded-xl border border-border p-6 mb-6 shadow-sm">
            <h3 className="text-lg font-bold text-foreground mb-4">
              {editing ? 'Chỉnh sửa thư mục' : 'Thêm thư mục mới'}
            </h3>
            <form onSubmit={saveFolder} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Tên thư mục *</label>
                <input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">Slug (đường dẫn)</label>
                <input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                  placeholder="Tự động tạo nếu để trống"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1">
                  Mật khẩu bảo vệ tải xuống (tùy chọn)
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="password"
                    value={formData.password}
                    disabled={formData.remove_password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none disabled:opacity-50"
                    placeholder={
                      editing?.has_password
                        ? 'Để trống nếu giữ nguyên mật khẩu cũ, hoặc nhập mật khẩu mới'
                        : 'Nhập mật khẩu (để trống nếu không khóa)'
                    }
                  />
                  {editing?.has_password && (
                    <label className="inline-flex items-center gap-2 text-sm text-red-600 cursor-pointer whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={formData.remove_password}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            remove_password: e.target.checked,
                            password: e.target.checked ? '' : formData.password,
                          })
                        }
                        className="w-4 h-4 rounded border-border"
                      />
                      Gỡ mật khẩu
                    </label>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Tất cả tài liệu thuộc thư mục có mật khẩu sẽ yêu cầu người dùng nhập đúng mật khẩu mới tải xuống được.
                </p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1">Mô tả</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                />
              </div>
              <div className="md:col-span-2 flex gap-2">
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
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Bảo mật</th>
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
                    <td className="px-6 py-4 text-sm">
                      {folder.has_password ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                          <Lock className="w-3 h-3" /> Có mật khẩu
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                          <Unlock className="w-3 h-3" /> Công khai
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{folder.category?.name || 'Không'}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(folder.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            setEditing(folder)
                            setError('')
                            setFormData({
                              name: folder.name,
                              slug: folder.slug,
                              description: folder.description || '',
                              parent_id: folder.parent_id || null,
                              category_id: folder.category_id || null,
                              password: '',
                              remove_password: false,
                            })
                            setFormOpen(true)
                          }}
                          className="text-blue-600 hover:text-blue-800"
                          title="Chỉnh sửa / Cài mật khẩu"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteFolder(folder.id)}
                          className="text-red-600 hover:text-red-800"
                          title="Xóa thư mục"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
