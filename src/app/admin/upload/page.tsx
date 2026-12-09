'use client'

import { useState, useCallback } from 'react'
import { Upload, FileText, Plus, Trash2, RefreshCw } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { supabase } from '@/lib/supabase'

const uploadSchema = z.object({
  title: z.string().min(1, 'Tên tài liệu không được để trống').max(200),
  description: z.string().max(1000).optional(),
  category_id: z.string().optional().nullable(),
  folder_id: z.string().optional().nullable(),
  keywords: z.string().optional(),
  visibility: z.enum(['public', 'private']),
  download_enabled: z.boolean().default(true),
})

type UploadFormValues = z.infer<typeof uploadSchema>

interface UploadedFile {
  file: File
  status: 'pending' | 'uploading' | 'success' | 'error'
  progress: number
  url?: string
  error?: string
  metadata?: UploadFormValues
}

export default function UploadPage() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [overallProgress, setOverallProgress] = useState(0)
  const [isUploading, setIsUploading] = useState(false)

  const form = useForm<UploadFormValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      title: '',
      description: '',
      category_id: '',
      folder_id: '',
      keywords: '',
      visibility: 'public',
      download_enabled: true,
    },
  })

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    addFiles(files)
  }, [])

  const handleSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    addFiles(files)
  }, [])

  const addFiles = (files: FileList | File[]) => {
    const newFiles = Array.from(files).map((file) => ({
      file,
      status: 'pending' as const,
      progress: 0,
    }))
    setUploadedFiles((prev) => [...prev, ...newFiles])
  }

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleUpload = async (index: number) => {
    const fileItem = uploadedFiles[index]
    if (!fileItem) return

    setUploadedFiles((prev) =>
      prev.map((f, i) => (i === index ? { ...f, status: 'uploading', progress: 10, error: undefined } : f))
    )

    try {
      const file = fileItem.file
      const allowedExts = [
        'pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv', 'ppt', 'pptx', 'txt',
        'jpg', 'jpeg', 'png', 'webp', 'svg', 'zip', 'rar', '7z',
      ]
      const ext = file.name.split('.').pop()?.toLowerCase() || ''
      if (!ext || !allowedExts.includes(ext)) {
        throw new Error('Định dạng file không được hỗ trợ')
      }
      if (file.size > 100 * 1024 * 1024) {
        throw new Error('File quá lớn (tối đa 100MB)')
      }

      // Upload trực tiếp từ trình duyệt lên Supabase Storage để không bị giới hạn 4.5MB của Vercel
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storageKey = `uploads/${Date.now()}/${safeFileName}`

      const { error: storageError } = await supabase.storage
        .from('files')
        .upload(storageKey, file, {
          contentType: file.type || 'application/octet-stream',
          cacheControl: '3600',
          upsert: false,
        })

      if (storageError) {
        throw new Error(storageError.message || 'Upload lên Storage thất bại')
      }

      setUploadedFiles((prev) =>
        prev.map((f, i) => (i === index ? { ...f, progress: 75 } : f))
      )

      const response = await fetch('/api/admin/files/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storage_key: storageKey,
          original_filename: file.name,
          mime_type: file.type || 'application/octet-stream',
          size: file.size,
          title: form.getValues('title') || file.name,
          description: form.getValues('description') || '',
          category_id: form.getValues('category_id') || null,
          folder_id: form.getValues('folder_id') || null,
          visibility: form.getValues('visibility'),
          download_enabled: form.getValues('download_enabled'),
        }),
      })

      const text = await response.text()
      let data: any = {}
      try {
        data = JSON.parse(text)
      } catch {
        throw new Error(text || `Lỗi server (${response.status})`)
      }

      if (!response.ok) throw new Error(data.error || 'Lưu thông tin tài liệu thất bại')

      setUploadedFiles((prev) =>
        prev.map((f, i) => (i === index ? { ...f, status: 'success', progress: 100, url: data.file?.storage_key } : f))
      )
    } catch (err: any) {
      setUploadedFiles((prev) =>
        prev.map((f, i) => (i === index ? { ...f, status: 'error', error: err.message } : f))
      )
    }
  }

  const handleRetry = (index: number) => {
    handleUpload(index)
  }

  const getFileIcon = (extension: string) => {
    const ext = extension.toLowerCase()
    if (['jpg', 'jpeg', 'png', 'webp', 'svg'].includes(ext)) return '🖼️'
    if (['pdf'].includes(ext)) return '📄'
    if (['doc', 'docx'].includes(ext)) return '📝'
    if (['xls', 'xlsx', 'csv'].includes(ext)) return '📊'
    if (['ppt', 'pptx'].includes(ext)) return '📽️'
    if (['zip', 'rar', '7z'].includes(ext)) return '📦'
    if (['txt'].includes(ext)) return '📃'
    return '📎'
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Upload tài liệu</h1>
          <p className="text-muted-foreground mt-1">
            Kéo thả hoặc chọn file từ máy tính để tải lên hệ thống
          </p>
        </div>

        {/* Drag & Drop Zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
            uploadedFiles.some((f) => f.status === 'uploading')
              ? 'border-primary bg-primary/5'
              : 'border-border bg-muted/50 hover:border-primary hover:bg-primary/5'
          }`}
        >
          <p className="mb-4">
            <Upload className="w-8 h-8 text-primary mx-auto mb-2" />
          </p>
          <p className="text-sm font-medium text-foreground mb-2">Kéo thả file vào đây hoặc</p>
          <button
            onClick={() => document.getElementById('file-input')?.click()}
            className="text-primary font-medium hover:underline"
          >
            chọn file từ máy tính
          </button>
          <input
            id="file-input"
            type="file"
            multiple
            onChange={handleSelect}
            className="hidden"
          />
          <p className="text-xs text-muted-foreground mt-4">
            Hỗ trợ: PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, JPG, PNG, ZIP và nhiều định dạng khác
          </p>
        </div>

        {/* File List */}
        {uploadedFiles.length > 0 && (
          <div className="mt-8 space-y-3">
            <h2 className="text-lg font-bold text-foreground mb-4">Danh sách file ({uploadedFiles.length})</h2>
            {uploadedFiles.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
                <div className="flex items-center gap-4 flex-1">
                  <span className="text-lg">{getFileIcon(file.file.name.split('.').pop() || '')}</span>
                  <div>
                    <p className="text-sm font-medium text-foreground truncate max-w-xs">{file.file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatSize(file.file.size)} • {file.file.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {file.status === 'pending' && (
                    <button
                      onClick={() => handleUpload(index)}
                      className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-blue-600 transition-colors"
                    >
                      Tải lên
                    </button>
                  )}
                  {file.status === 'uploading' && (
                    <div className="w-48 h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary transition-all duration-300" style={{ width: `${file.progress}%` }} />
                    </div>
                  )}
                  {file.status === 'success' && (
                    <span className="text-xs text-green-600 flex items-center gap-1">
                      ✓ Thành công
                    </span>
                  )}
                  {file.status === 'error' && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-red-600">✗ Lỗi: {file.error}</span>
                      <button
                        onClick={() => handleRetry(index)}
                        className="text-xs text-primary underline"
                      >
                        Thử lại
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() => removeFile(index)}
                    className="text-muted-foreground hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upload Form (shown after at least one success) */}
        {uploadedFiles.some((f) => f.status === 'success') && (
          <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-bold text-foreground mb-6">Cấu hình tài liệu</h2>
            <form onSubmit={form.handleSubmit(async (values) => {
              // Apply metadata to all pending/success files
              setUploadedFiles((prev) =>
                prev.map((f) => ({
                  ...f,
                  metadata: values,
                  status: f.status === 'success' ? 'success' : f.status,
                }))
              )
              alert('Đã áp dụng cấu hình cho các tài liệu')
            })}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Tên tài liệu</label>
                  <input
                    {...form.register('title')}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                  {form.formState.errors.title && (
                    <p className="text-xs text-red-600">{form.formState.errors.title.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Danh mục</label>
                  <select
                    {...form.register('category_id')}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                  >
                    <option value="">Không phân loại</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Thông tin thêm</label>
                  <textarea
                    {...form.register('description')}
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Từ khóa</label>
                  <input
                    {...form.register('keywords')}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                    placeholder="từ khóa 1, từ khóa 2"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Quyền truy cập</label>
                  <select
                    {...form.register('visibility')}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                  >
                    <option value="public">Công khai</option>
                    <option value="private">Riêng tư</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      {...form.register('download_enabled')}
                      type="checkbox"
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    Cho phép tải xuống
                  </label>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-6 py-2.5 rounded-lg bg-primary text-white font-medium hover:bg-blue-600 disabled:opacity-60 transition-colors"
                >
                  Hoàn tất upload
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
