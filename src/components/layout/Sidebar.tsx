'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDays, ListTodo, LayoutGrid, BarChart2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { AgentStatusBar } from './AgentStatusBar'
import { EnergySelector } from '@/components/input/EnergySelector'

const navItems = [
  { href: '/today',    label: 'Today',    icon: CalendarDays },
  { href: '/tasks',    label: 'Tasks',    icon: ListTodo     },
  { href: '/week',     label: 'Week',     icon: LayoutGrid   },
  { href: '/insights', label: 'Insights', icon: BarChart2    },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-64 h-screen bg-surface border-r border-border flex flex-col sticky top-0">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-border">
        <span className="font-serif text-2xl text-ink">StudyPlanner</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
              pathname === href || pathname.startsWith(href + '?')
                ? 'bg-accent-light text-accent font-medium'
                : 'text-ink-muted hover:text-ink hover:bg-border/50'
            )}
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
      </nav>

      {/* Energy + Agent status */}
      <div className="px-4 py-4 border-t border-border space-y-4">
        <EnergySelector />
        <AgentStatusBar />
      </div>
    </aside>
  )
}
