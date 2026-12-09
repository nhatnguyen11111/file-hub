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
  speedMbps?: number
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

  const uploadDirectWithProgress = (
    storageKey: string,
    file: File,
    accessToken: string,
    onProgress: (percent: number, speedMbps: number) => void
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
      const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      const encodedPath = storageKey.split('/').map(encodeURIComponent).join('/')
      const url = `${supabaseUrl}/storage/v1/object/files/${encodedPath}`

      const xhr = new XMLHttpRequest()
      const startTime = performance.now()

      xhr.open('POST', url, true)
      xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`)
      xhr.setRequestHeader('apikey', supabaseAnonKey)
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
      xhr.setRequestHeader('x-upsert', 'false')
      xhr.setRequestHeader('cache-control', '31536000')

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const elapsedSec = Math.max((performance.now() - startTime) / 1000, 0.1)
          const mbps = event.loaded / (1024 * 1024) / elapsedSec
          const percent = Math.min(95, Math.round((event.loaded / event.total) * 95))
          onProgress(percent, mbps)
        }
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve()
        } else {
          try {
            const err = JSON.parse(xhr.responseText)
            reject(new Error(err.message || err.error || `Upload lỗi (${xhr.status})`))
          } catch {
            reject(new Error(xhr.responseText || `Upload lỗi (${xhr.status})`))
          }
        }
      }

      xhr.onerror = () => reject(new Error('Lỗi kết nối mạng khi upload'))
      xhr.send(file)
    })
  }

  const handleUpload = async (index: number) => {
    const fileItem = uploadedFiles[index]
    if (!fileItem) return

    setUploadedFiles((prev) =>
      prev.map((f, i) => (i === index ? { ...f, status: 'uploading', progress: 1, speedMbps: 0, error: undefined } : f))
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

      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        throw new Error('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại')
      }

      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const storageKey = `uploads/${Date.now()}_${index}/${safeFileName}`

      // Upload raw binary trực tiếp lên Supabase Storage kèm tiến độ & tốc độ thực tế
      await uploadDirectWithProgress(storageKey, file, session.access_token, (percent, speedMbps) => {
        setUploadedFiles((prev) =>
          prev.map((f, i) => (i === index ? { ...f, progress: percent, speedMbps } : f))
        )
      })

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

  const handleUploadAll = async () => {
    const pendingIndices = uploadedFiles
      .map((f, i) => (f.status === 'pending' || f.status === 'error' ? i : -1))
      .filter((i) => i !== -1)

    if (pendingIndices.length === 0) return
    setIsUploading(true)

    // Chạy song song tối đa 3 luồng upload cùng lúc để tối ưu băng thông
    const concurrency = 3
    let cursor = 0
    const workers = Array.from({ length: Math.min(concurrency, pendingIndices.length) }, async () => {
      while (cursor < pendingIndices.length) {
        const nextIdx = pendingIndices[cursor++]
        await handleUpload(nextIdx)
      }
    })
    await Promise.all(workers)
    setIsUploading(false)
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-foreground">Danh sách file ({uploadedFiles.length})</h2>
              {uploadedFiles.some((f) => f.status === 'pending' || f.status === 'error') && (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={handleUploadAll}
                  className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-60 transition-colors"
                >
                  {isUploading ? 'Đang tải lên...' : 'Tải lên tất cả'}
                </button>
              )}
            </div>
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
                    <div className="flex items-center gap-3">
                      <div className="w-40 sm:w-48 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary transition-all duration-150" style={{ width: `${file.progress}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                        {file.progress}%{file.speedMbps ? ` • ${file.speedMbps.toFixed(1)} MB/s` : ''}
                      </span>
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
