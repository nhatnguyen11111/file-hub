'use client'

import Link from 'next/link'
import { ExternalLink, Copy, Check, FileText, Image, FileArchive, Lock } from 'lucide-react'
import { useState } from 'react'
import { DownloadButton } from '@/components/public/download-button'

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
    ZIP: FileArchive,
    RAR: FileArchive,
    '7Z': FileArchive,
  }
  const Icon = iconMap[ext] || FileText

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.origin + '/files/' + file.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const subtitle =
    file.description?.trim() ||
    (file.original_filename && file.original_filename !== file.title ? file.original_filename : null)

  return (
    <article className="p-5 sm:p-6 rounded-xl bg-card border border-border hover:border-primary/60 hover:shadow-md transition-all group">
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
        <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
          <Icon className="w-7 h-7" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href={`/files/${file.id}`}
                className="text-lg font-bold text-foreground group-hover:text-primary transition-colors break-words"
              >
                {file.title}
              </Link>
              {subtitle && (
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-secondary transition-colors shrink-0"
              title="Sao chép liên kết"
            >
              {copied ? (
                <Check className="w-4 h-4 text-green-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-3 mb-4">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-secondary text-foreground font-medium">
              {file.category?.name || 'Không phân loại'}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary/10 text-primary font-semibold">
              {ext}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-muted text-muted-foreground">
              {formatSize(file.size)}
            </span>
            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-muted text-muted-foreground">
              {file.download_count || 0} lượt tải
            </span>
            {file.folder?.has_password && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-100 text-amber-800 font-medium">
                <Lock className="w-3 h-3" /> Có mật khẩu
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <DownloadButton
              fileId={file.id}
              folderProtected={Boolean(file.folder?.has_password)}
              folderName={file.folder?.name}
            />
            <Link
              href={`/files/${file.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary border border-border hover:bg-secondary rounded-lg transition-colors"
            >
              Xem chi tiết
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}

function formatSize(bytes: number): string {
  if (!bytes) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
