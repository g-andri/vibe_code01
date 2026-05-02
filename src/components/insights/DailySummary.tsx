'use client'

import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import type { DailySummary as DailySummaryType } from '@/types'
import { Sparkles } from 'lucide-react'

interface DailySummaryProps {
  date?: string
}

export function DailySummary({ date }: DailySummaryProps) {
  const targetDate = date ?? format(new Date(), 'yyyy-MM-dd')
  const [summary, setSummary] = useState<DailySummaryType | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/summary?date=${targetDate}`)
      .then(r => r.json())
      .then(json => setSummary(json.data?.summary ?? null))
      .finally(() => setLoading(false))
  }, [targetDate])

  if (loading) {
    return (
      <div className="bg-surface border border-border rounded-xl p-6 animate-pulse">
        <div className="h-4 bg-border rounded w-3/4 mb-2" />
        <div className="h-4 bg-border rounded w-1/2" />
      </div>
    )
  }

  if (!summary) {
    return (
      <div className="bg-surface border border-border rounded-xl p-6 text-ink-muted text-sm">
        No summary available yet. Complete some tasks to generate one.
      </div>
    )
  }

  const score = summary.productivityScore ?? 0

  return (
    <div className="bg-surface border border-border rounded-xl p-6 space-y-3 animate-slide-up">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-gold" />
          <span className="font-serif text-lg text-ink">Today&apos;s verdict</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-16 h-2 bg-border rounded-full overflow-hidden">
            <div className="h-full bg-green rounded-full" style={{ width: `${score * 10}%` }} />
          </div>
          <span className="text-sm font-mono text-ink-muted">{score}/10</span>
        </div>
      </div>

      <p className="text-sm text-ink leading-relaxed">{summary.summaryText}</p>

      <div className="flex gap-4 pt-1">
        <div>
          <p className="text-xs text-ink-muted">Planned</p>
          <p className="font-mono text-lg font-semibold text-ink">{summary.tasksPlanned}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Done</p>
          <p className="font-mono text-lg font-semibold text-green">{summary.tasksDone}</p>
        </div>
        <div>
          <p className="text-xs text-ink-muted">Completion</p>
          <p className="font-mono text-lg font-semibold text-ink">
            {summary.tasksPlanned > 0 ? Math.round(summary.tasksDone / summary.tasksPlanned * 100) : 0}%
          </p>
        </div>
      </div>
    </div>
  )
}
