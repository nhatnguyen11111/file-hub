'use client'

import { Download, ExternalLink, Copy, FileText, Image, Download as DownloadIcon } from 'lucide-react'
import { useState } from 'react'

interface FileCardProps {
  file: any
}

export function FileCard({ file }: FileCardProps) {
  const [copied, setCopied] = useState(false)

  const ext = file.extension?.toUpperCase() || 'FILE'
  const iconMap: Record<string, React.ElementType> = {
    PDF: FileText,
    DOC: FileText,
    DOCX: FileText,
    XLS: FileText,
    XLSX: FileText,
    PPT: FileText,
    PPTX: FileText,
    TXT: FileText,
    JPG: Image,
    JPEG: Image,
    PNG: Image,
    WEBP: Image,
    SVG: Image,
    ZIP: DownloadIcon,
    RAR: DownloadIcon,
    '7Z': DownloadIcon,
  }
  const Icon = iconMap[ext] || FileText

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.origin + '/files/' + file.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <article className="p-6 rounded-xl bg-card border border-border hover:border-primary hover:shadow-md transition-all group">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center text-primary lg:shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
          <Icon className="w-8 h-8" />
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">{file.title}</h3>
            <button
              onClick={handleCopy}
              className="p-2 text-muted-foreground hover:text-primary transition-colors"
              title="Sao chép liên kết"
            >
              {copied ? (
                <span className="text-green-600">✓</span>
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="text-sm text-muted-foreground truncate mb-3">{file.original_filename}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-muted-foreground mb-4">
            <span><span className="text-foreground font-medium">Danh mục:</span> {file.category?.name || 'Không phân loại'}</span>
            <span><span className="text-foreground font-medium">Định dạng:</span> {ext}</span>
            <span><span className="text-foreground font-medium">Dung lượng:</span> {formatSize(file.size)}</span>
            <span><span className="text-foreground font-medium">Lượt tải:</span> {file.download_count}</span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`/api/public/downloads/${file.id}`}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-blue-600 transition-colors"
            >
              <Download className="w-4 h-4" /> Tải xuống
            </a>
            <a
              href={`/files/${file.id}`}
              className="px-4 py-2.5 text-sm font-medium text-primary hover:bg-secondary rounded-lg transition-colors"
            >
              Xem chi tiết <ExternalLink className="w-3 h-3 ml-1" />
            </a>
          </div>
        </div>
      </div>
    </article>
  )
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
