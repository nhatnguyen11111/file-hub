'use client'

import { useState, useEffect } from 'react'
import { Settings, Shield, Download, BarChart3, Clock, FileText, RefreshCw } from 'lucide-react'

interface SystemSetting {
  id: string
  setting_key: string
  setting_value: string
  updated_at: string
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SystemSetting[]>([])
  const [loading, setLoading] = useState(true)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  useEffect(() => {
    loadSettings()
  }, [])

  async function loadSettings() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/system-settings')
      const data = await res.json()
      setSettings(data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  async function saveSetting(key: string, value: string) {
    try {
      const res = await fetch('/api/admin/system-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setting_key: key, setting_value: value }),
      })
      if (res.ok) {
        setEditingKey(null)
        loadSettings()
      }
    } catch (err) {
      console.error(err)
    }
  }

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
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
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Cài đặt hệ thống</h1>
          <p className="text-muted-foreground">Quản lý cấu hình hệ thống FILE HUB</p>
        </div>

        {/* System Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                <Shield className="w-5 h-5" />
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Phiên bản</p>
                <p className="text-sm font-semibold text-foreground">1.0.0</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center text-green-600">
                <Download className="w-5 h-5" />
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Giới hạn upload</p>
                <p className="text-sm font-semibold text-foreground">100 MB</p>
              </div>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                <FileText className="w-5 h-5" />
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Định dạng hỗ trợ</p>
                <p className="text-sm font-semibold text-foreground">17+</p>
              </div>
            </div>
          </div>
        </div>

        {/* Settings Table */}
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Khóa cài đặt</th>
                <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Giá trị</th>
                <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Cập nhật</th>
                <th className="px-6 py-3 text-sm font-medium text-muted-foreground">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {(settings.length > 0 ? settings : [
                { setting_key: 'max_file_size_mb', setting_value: '100', updated_at: new Date().toISOString() },
                { setting_key: 'site_name', setting_value: 'FILE HUB', updated_at: new Date().toISOString() },
                { setting_key: 'site_description', setting_value: 'Hệ thống quản lý và chia sẻ tài liệu trực tuyến', updated_at: new Date().toISOString() },
                { setting_key: 'allow_registration', setting_value: 'false', updated_at: new Date().toISOString() },
              ]).map((setting) => {
                const isEditing = editingKey === setting.setting_key
                return (
                  <tr key={setting.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-foreground">{setting.setting_key}</p>
                    </td>
                    <td className="px-6 py-4">
                      {isEditing ? (
                        <input
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:ring-2 focus:ring-primary focus:outline-none"
                          autoFocus
                        />
                      ) : (
                        <span className="text-sm text-muted-foreground break-all">{setting.setting_value}</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(setting.updated_at).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {isEditing ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => saveSetting(setting.setting_key, editValue)}
                            className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-medium hover:bg-blue-600 transition-colors"
                          >
                            Lưu
                          </button>
                          <button
                            onClick={() => setEditingKey(null)}
                            className="px-3 py-1.5 rounded-lg border border-border text-muted-foreground text-xs hover:bg-secondary transition-colors"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => { setEditingKey(setting.setting_key); setEditValue(setting.setting_value) }}
                          className="text-blue-600 hover:underline text-xs"
                        >
                          Chỉnh sửa
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Storage Info */}
          <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-sm">
            <h3 className="text-lg font-bold text-foreground mb-4">Thông tin lưu trữ</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Số lượng tài liệu</span>
                <span className="text-sm text-foreground font-medium">0</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Tổng dung lượng</span>
                <span className="text-sm text-foreground font-medium">0 Bytes</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Bucket R2</span>
                <span className="text-sm text-foreground font-medium">files</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
