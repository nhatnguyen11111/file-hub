'use client'

import { useState, useEffect } from 'react'
import { Activity, Search, Filter, Clock, User, FileText, Folder, Trash2, Edit, Shield, Settings } from 'lucide-react'

interface ActivityLog {
  id: string
  admin_id?: string | null
  action: string
  target_type: string
  target_id: string
  metadata?: any
  created_at: string
  admin_email?: string | null
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [actionFilter, setActionFilter] = useState('all')

  const actionIcons: Record<string, React.ElementType> = {
    upload: FileText,
    update: Edit,
    delete: Trash2,
    restore: RestoreIcon,
    create_category: Folder,
    create_folder: Folder,
    login: User,
    update_version: FileText,
    change_visibility: Shield,
    update_setting: Settings,
  }

  useEffect(() => {
    loadLogs()
  }, [search, actionFilter])

  async function loadLogs() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (actionFilter !== 'all') params.set('action', actionFilter)
      const res = await fetch(`/api/admin/activity-logs?${params}`)
      const data = await res.json()
      setLogs(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      upload: 'Tải lên',
      update: 'Chỉnh sửa',
      delete: 'Xóa',
      restore: 'Khôi phục',
      create_category: 'Tạo danh mục',
      create_folder: 'Tạo thư mục',
      login: 'Đăng nhập',
      update_version: 'Cập nhật phiên bản',
      change_visibility: 'Thay đổi quyền',
      update_setting: 'Cập nhật cài đặt',
    }
    return labels[action] || action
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Nhật ký hoạt động</h1>
          <p className="text-muted-foreground">Theo dõi tất cả hành động của admin trong hệ thống</p>
        </div>

        <div className="flex gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Tìm kiếm hành động..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-4 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
          >
            <option value="all">Tất cả hành động</option>
            <option value="upload">Tải lên</option>
            <option value="update">Chỉnh sửa</option>
            <option value="delete">Xóa</option>
            <option value="restore">Khôi phục</option>
            <option value="login">Đăng nhập</option>
          </select>
        </div>

        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Thời gian</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Admin</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Hành động</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Đối tượng</th>
                  <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const Icon = actionIcons[log.action] || Activity
                  return (
                    <tr key={log.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm text-muted-foreground">{new Date(log.created_at).toLocaleDateString('vi-VN')}</div>
                        <div className="text-xs text-muted-foreground">{new Date(log.created_at).toLocaleTimeString('vi-VN')}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs">
                            {log.admin_email?.charAt(0) || '?'}
                          </div>
                          <span className="text-sm text-foreground">{log.admin_email || 'Hệ thống'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-foreground">{getActionLabel(log.action)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {log.target_type} #{log.target_id}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {log.metadata ? JSON.stringify(log.metadata).slice(0, 80) : '-'}
                      </td>
                    </tr>
                  )
                })}
                {logs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">
                      Chưa có nhật ký hoạt động nào.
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

function RestoreIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3 7v4a2 2 0 0 0 2 2h4" />
      <path d="M21 15v-4a2 2 0 0 0-2-2h-4" />
      <path d="M7 17l-2-2 2-2" />
      <path d="M17 7l2 2-2 2" />
    </svg>
  )
}
