'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  LayoutDashboard,
  FileText,
  Upload,
  Folder,
  Layers,
  History,
  Trash2,
  BarChart3,
  Activity,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Quản lý tài liệu', href: '/admin/files', icon: FileText },
  { name: 'Upload tài liệu', href: '/admin/upload', icon: Upload },
  { name: 'Danh mục', href: '/admin/categories', icon: Folder },
  { name: 'Thư mục', href: '/admin/folders', icon: Layers },
  { name: 'Phiên bản', href: '/admin/versions', icon: History },
  { name: 'Thùng rác', href: '/admin/trash', icon: Trash2 },
  { name: 'Thống kê', href: '/admin/stats', icon: BarChart3 },
  { name: 'Nhật ký hoạt động', href: '/admin/logs', icon: Activity },
  { name: 'Cài đặt hệ thống', href: '/admin/settings', icon: Settings },
]

export default function AdminSidebar({ className }: { className?: string }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={`fixed left-0 top-14 h-[calc(100vh-56px)] w-64 bg-card border-r border-border z-40 transition-all duration-300 ${
        collapsed ? '-translate-x-full' : ''
      } md:relative md:translate-x-0 ${className || ''}`}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-4 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold">
              FH
            </div>
            <span className={collapsed ? 'hidden' : 'font-bold text-lg text-foreground'}>FILE HUB</span>
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 text-muted-foreground hover:text-primary transition-colors"
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <X className="w-5 h-5" />}
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  typeof window !== 'undefined' && window.location.pathname === item.href
                    ? 'bg-primary text-white'
                    : 'text-muted-foreground hover:bg-secondary hover:text-primary'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className={collapsed ? 'hidden' : 'block'}>{item.name}</span>
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <button
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className={collapsed ? 'hidden' : 'block'}>Đăng xuất</span>
          </button>
        </div>
      </div>
    </aside>
  )
}

export function MobileSidebarOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 md:hidden"
      onClick={onClose}
    ></div>
  )
}
