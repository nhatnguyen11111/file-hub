'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Save, Loader2 } from 'lucide-react'

interface Category {
  id: string
  name: string
}

interface Folder {
  id: string
  name: string
}

export default function EditFilePage() {
  const params = useParams()
  const router = useRouter()
  const fileId = params.id as string

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [categories, setCategories] = useState<Category[]>([])
  const [folders, setFolders] = useState<Folder[]>([])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [folderId, setFolderId] = useState('')
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [downloadEnabled, setDownloadEnabled] = useState(true)
  const [originalFilename, setOriginalFilename] = useState('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError('')
      try {
        const [fileRes, catRes, folderRes] = await Promise.all([
          fetch(`/api/admin/files/${fileId}`),
          fetch('/api/admin/categories'),
          fetch('/api/admin/folders'),
        ])

        const fileData = await fileRes.json()
        if (!fileRes.ok) {
          throw new Error(fileData.error || 'Không tìm thấy tài liệu')
        }

        setTitle(fileData.title || '')
        setDescription(fileData.description || '')
        setCategoryId(fileData.category_id || '')
        setFolderId(fileData.folder_id || '')
        setVisibility(fileData.visibility === 'private' ? 'private' : 'public')
        setDownloadEnabled(fileData.download_enabled !== false)
        setOriginalFilename(fileData.original_filename || '')

        const catData = await catRes.json()
        const folderData = await folderRes.json()
        setCategories(Array.isArray(catData) ? catData : [])
        setFolders(Array.isArray(folderData) ? folderData : [])
      } catch (err: any) {
        setError(err.message || 'Không thể tải thông tin tài liệu')
      } finally {
        setLoading(false)
      }
    }

    if (fileId) load()
  }, [fileId])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const res = await fetch(`/api/admin/files/${fileId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description,
          category_id: categoryId || null,
          folder_id: folderId || null,
          visibility,
          download_enabled: downloadEnabled,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Cập nhật thất bại')
      }

      setSuccess('Đã lưu thay đổi thành công!')
      setTimeout(() => {
        router.push('/admin/files')
        router.refresh()
      }, 600)
    } catch (err: any) {
      setError(err.message || 'Lỗi khi lưu thay đổi')
    } finally {
      setSaving(false)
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
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link
            href="/admin/files"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại danh sách tài liệu
          </Link>
          <h1 className="text-2xl font-bold text-foreground">Chỉnh sửa tài liệu</h1>
          {originalFilename && (
            <p className="text-sm text-muted-foreground mt-1">Tên file gốc: {originalFilename}</p>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-5">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Tên tài liệu <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Mô tả</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
              placeholder="Nhập mô tả tài liệu..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Danh mục</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="">Không phân loại</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Thư mục</label>
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="">Không thuộc thư mục</option>
                {folders.map((folder) => (
                  <option key={folder.id} value={folder.id}>
                    {folder.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Quyền truy cập</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'public' | 'private')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
              >
                <option value="public">Công khai</option>
                <option value="private">Riêng tư</option>
              </select>
            </div>

            <div className="flex items-center pt-6">
              <label className="inline-flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={downloadEnabled}
                  onChange={(e) => setDownloadEnabled(e.target.checked)}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                />
                <span className="text-sm font-medium text-foreground">Cho phép tải xuống</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Link
              href="/admin/files"
              className="px-4 py-2.5 rounded-lg border border-border text-sm font-medium text-muted-foreground hover:bg-secondary transition-colors"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-60 transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
