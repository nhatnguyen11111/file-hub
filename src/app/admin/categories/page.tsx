'use client'

import { useState, useEffect } from 'react'
import { Folder, Search, Plus, Edit, Trash2, ChevronLeft } from 'lucide-react'
import Link from 'next/link'

interface Category {
  id: string
  name: string
  slug: string
  description?: string | null
  icon?: string | null
  color?: string | null
  status: string
  sort_order: number
  parent_id?: string | null
  created_at: string
  updated_at: string
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    description: '',
    icon: '',
    color: '',
    status: 'active' as string,
    sort_order: '0',
    parent_id: '' as string | null,
  })

  useEffect(() => {
    loadCategories()
  }, [])

  async function loadCategories() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/categories')
      const data = await res.json()
      setCategories(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault()
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          sort_order: parseInt(formData.sort_order) || 0,
          parent_id: formData.parent_id || null,
        }),
      })
      if (res.ok) {
        setFormOpen(false)
        setEditing(null)
        loadCategories()
      }
    } catch (err) {
      console.error(err)
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm('Xóa danh mục này sẽ ảnh hưởng đến tài liệu thuộc danh mục. Bạn có chắc?')) return
    try {
      await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' })
      loadCategories()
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
            <h1 className="text-2xl font-bold text-foreground">Quản lý danh mục</h1>
            <p className="text-muted-foreground">Tổ chức tài liệu theo danh mục</p>
          </div>
          <button
            onClick={() => { setEditing(null); setFormData({ name: '', slug: '', description: '', icon: '', color: '', status: 'active', sort_order: '0', parent_id: null }); setFormOpen(true) }}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            <Plus className="w-4 h-4" /> Thêm danh mục
          </button>
        </div>

        {/* Form */}
        {formOpen && (
          <div className="bg-card rounded-xl border border-border p-6 mb-6 shadow-sm">
            <h3 className="text-lg font-bold text-foreground mb-4">
              {editing ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
            </h3>
            <form onSubmit={saveCategory} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="col-span-1 md:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1">Tên danh mục *</label>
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
                  placeholder="danh-muc-vat-ly"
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
              <div className="col-span-1 md:col-span-1">
                <label className="block text-sm font-medium text-foreground mb-1">Trạng thái</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                >
                  <option value="active">Hoạt động</option>
                  <option value="inactive">Không hoạt động</option>
                </select>
              </div>
              <div className="col-span-1 md:col-span-1">
                <label className="block text-sm font-medium text-foreground mb-1">Thứ tự</label>
                <input
                  type="number"
                  value={formData.sort_order}
                  onChange={(e) => setFormData({ ...formData, sort_order: e.target.value })}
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
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Tên</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Slug</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Danh mục cha</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Trạng thái</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Ngày tạo</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Hành động</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium">{cat.icon || '📁'}</span>
                        <span className="text-sm font-medium text-foreground">{cat.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{cat.slug}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{cat.parent_id ? 'Có' : 'Không'}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        cat.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {cat.status === 'active' ? 'Hoạt động' : 'Không hoạt động'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(cat.created_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditing(cat)
                            setFormData({
                              name: cat.name,
                              slug: cat.slug,
                              description: cat.description || '',
                              icon: cat.icon || '',
                              color: cat.color || '',
                              status: cat.status,
                              sort_order: String(cat.sort_order),
                              parent_id: cat.parent_id || null,
                            })
                            setFormOpen(true)
                          }}
                          className="text-blue-600 hover:underline"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteCategory(cat.id)}
                          className="text-red-600 hover:underline"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {categories.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">
                      Chưa có danh mục nào.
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
