'use client'

import { LayoutGrid, List } from 'lucide-react'
import { useState } from 'react'

export function ViewModeToggle() {
  const [view, setView] = useState<'grid' | 'list'>('grid')

  return (
    <div className="flex items-center gap-2 border border-border rounded-lg p-1">
      <button
        onClick={() => setView('grid')}
        className={`p-2 rounded-md transition-colors ${
          view === 'grid' ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-secondary'
        }`}
        title="Xem lưới"
      >
        <LayoutGrid className="w-4 h-4" />
      </button>
      <button
        onClick={() => setView('list')}
        className={`p-2 rounded-md transition-colors ${
          view === 'list' ? 'bg-primary text-white' : 'text-muted-foreground hover:bg-secondary'
        }`}
        title="Xem danh sách"
      >
        <List className="w-4 h-4" />
      </button>
    </div>
  )
}
