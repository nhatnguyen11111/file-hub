'use client'

import { useState, useEffect } from 'react'
import {
  LayoutDashboard,
  FileText,
  Download,
  Users,
  Clock,
  Folder,
  Activity,
  TrendingUp,
  Trash2,
} from 'lucide-react'

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null)
  const [activity, setActivity] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const [statsRes, activityRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/activity-logs?limit=10'),
      ])
      const statsData = await statsRes.json()
      const activityData = await activityRes.json()
      if (statsRes.ok) setStats(statsData)
      setActivity(Array.isArray(activityData) ? activityData : [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  const statCards = [
    {
      title: 'Tổng tài liệu',
      value: stats?.total_files || 0,
      icon: FileText,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Tổng danh mục',
      value: stats?.total_categories || 0,
      icon: Folder,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
    {
      title: 'Tổng dung lượng',
      value: formatSize(stats?.total_size || 0),
      icon: Download,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: 'Lượt tải xuống',
      value: stats?.total_downloads || 0,
      icon: TrendingUp,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
    },
  ]

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Tổng quan về hệ thống quản lý tài liệu</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((card) => (
            <div key={card.title} className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{card.title}</p>
                  <p className="text-2xl font-bold text-foreground">{card.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg ${card.bg} flex items-center justify-center ${card.color}`}>
                  <card.icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts & Recent Files */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Recent Files */}
          <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-foreground">Tài liệu mới nhất</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="pb-3 text-sm font-medium text-muted-foreground">Tên tài liệu</th>
                    <th className="pb-3 text-sm font-medium text-muted-foreground">Danh mục</th>
                    <th className="pb-3 text-sm font-medium text-muted-foreground">Kích thước</th>
                    <th className="pb-3 text-sm font-medium text-muted-foreground">Lượt tải</th>
                    <th className="pb-3 text-sm font-medium text-muted-foreground">Ngày upload</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats?.recent_files || []).map((file: any) => (
                    <tr key={file.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                      <td className="py-3 text-sm text-foreground">{file.title}</td>
                      <td className="py-3 text-sm text-muted-foreground">{file.category?.name || 'Không'}</td>
                      <td className="py-3 text-sm text-muted-foreground">{formatSize(file.size)}</td>
                      <td className="py-3 text-sm text-muted-foreground">{file.download_count}</td>
                      <td className="py-3 text-sm text-muted-foreground">{new Date(file.created_at).toLocaleDateString('vi-VN')}</td>
                    </tr>
                  ))}
                  {(stats?.recent_files || []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-muted-foreground">Chưa có tài liệu nào.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Activity */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-foreground">Hoạt động gần đây</h2>
            </div>
            <div className="space-y-4">
              {(activity || []).map((log: any) => (
                <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border border-border bg-muted/50">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-xs font-medium">
                    {getActionIcon(log.action)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-foreground">{log.action}</p>
                    <p className="text-xs text-muted-foreground">
                      {log.admin_email || 'Hệ thống'} • {new Date(log.created_at).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                </div>
              ))}
              {(activity || []).length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">Chưa có hoạt động nào.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function getActionIcon(action: string) {
  const icons: Record<string, React.ElementType> = {
    upload: FileText,
    update: FileText,
    delete: Trash2,
    create_category: Folder,
    login: LayoutDashboard,
  }
  const Icon = icons[action] || Activity
  return <Icon className="w-4 h-4" />
}

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
