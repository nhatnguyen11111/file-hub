'use client'

import { useState, useEffect } from 'react'
import { FileText, Folder, Download, HardDrive, Calendar, RefreshCw } from 'lucide-react'

interface StatsData {
  total_files: number
  total_categories: number
  total_size: number
  total_downloads: number
  files_this_month: number
}

export default function AdminStatsPage() {
  const [stats, setStats] = useState<StatsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  async function loadStats() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/stats')
      const data = await res.json()
      if (res.ok) setStats(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const formatSize = (bytes: number): string => {
    if (!bytes) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const cards = [
    { title: 'Tổng tài liệu', value: stats?.total_files ?? 0, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
    { title: 'Tài liệu tháng này', value: stats?.files_this_month ?? 0, icon: Calendar, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { title: 'Tổng danh mục', value: stats?.total_categories ?? 0, icon: Folder, color: 'text-purple-600', bg: 'bg-purple-50' },
    { title: 'Tổng dung lượng', value: formatSize(stats?.total_size ?? 0), icon: HardDrive, color: 'text-green-600', bg: 'bg-green-50' },
    { title: 'Tổng lượt tải xuống', value: stats?.total_downloads ?? 0, icon: Download, color: 'text-orange-600', bg: 'bg-orange-50' },
  ]

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Thống kê</h1>
            <p className="text-muted-foreground mt-1">Số liệu tổng hợp về tài liệu và lượt tải xuống</p>
          </div>
          <button
            type="button"
            onClick={loadStats}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-card text-sm text-foreground hover:bg-secondary transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((card) => (
            <div key={card.title} className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{card.title}</p>
                  <p className="text-3xl font-bold text-foreground mt-2">{card.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl ${card.bg} flex items-center justify-center ${card.color}`}>
                  <card.icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
