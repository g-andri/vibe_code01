'use client'

import { useEffect, useState } from 'react'
import { DailySummary } from '@/components/insights/DailySummary'
import { ProductivityChart } from '@/components/insights/ProductivityChart'
import { useTasks } from '@/hooks/useTasks'
import { Flame } from 'lucide-react'

export default function InsightsPage() {
  const { tasks } = useTasks({ status: 'done' })
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    // Calculate streak: days in a row with ≥70% completion
    // Simplified: count done tasks in past 7 days
    const recentDone = tasks.filter(t => {
      if (!t.updatedAt) return false
      const d = new Date(t.updatedAt)
      const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7)
      return d > weekAgo
    })
    setStreak(Math.min(recentDone.length, 7))
  }, [tasks])

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <h2 className="font-serif text-2xl text-ink">Insights</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface border border-border rounded-xl p-4">
          <div className="flex items-center gap-2">
            <Flame size={18} className="text-accent" />
            <p className="text-sm font-medium text-ink">Streak</p>
          </div>
          <p className="font-serif text-4xl text-accent mt-2">{streak}</p>
          <p className="text-xs text-ink-muted">days active this week</p>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4">
          <p className="text-sm font-medium text-ink">Tasks done</p>
          <p className="font-serif text-4xl text-green mt-2">{tasks.length}</p>
          <p className="text-xs text-ink-muted">total completed</p>
        </div>

        <div className="bg-surface border border-border rounded-xl p-4">
          <p className="text-sm font-medium text-ink">Avg accuracy</p>
          <p className="font-serif text-4xl text-blue mt-2">
            {tasks.length > 0
              ? `${Math.round(tasks.filter(t => t.actualMinutes && t.estimatedMax && Math.abs(t.actualMinutes - t.estimatedMax) / t.estimatedMax < 0.2).length / tasks.length * 100)}%`
              : '—'}
          </p>
          <p className="text-xs text-ink-muted">within 20% of estimate</p>
        </div>
      </div>

      <DailySummary />
      <ProductivityChart />
    </div>
  )
}
