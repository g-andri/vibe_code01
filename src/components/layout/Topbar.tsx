'use client'

import { format } from 'date-fns'
import { RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSchedule } from '@/hooks/useSchedule'

export function Topbar() {
  const { replan, loading } = useSchedule()
  const today = format(new Date(), 'EEEE, MMMM d')

  return (
    <header className="h-14 border-b border-border bg-surface flex items-center justify-between px-6 sticky top-0 z-10">
      <span className="font-serif text-lg text-ink">{today}</span>
      <Button
        variant="ghost"
        size="sm"
        onClick={replan}
        disabled={loading}
        className="gap-2 text-ink-muted"
      >
        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        Replan
      </Button>
    </header>
  )
}
