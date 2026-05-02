'use client'

import { Suspense } from 'react'
import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { format } from 'date-fns'
import { useSchedule } from '@/hooks/useSchedule'
import { DayTimeline } from '@/components/schedule/DayTimeline'
import { TaskInput } from '@/components/input/TaskInput'
import { ConfirmModal } from '@/components/input/ConfirmModal'
import type { IntakeOutput, ReservedSlot } from '@/types'

function TodayContent() {
  const searchParams  = useSearchParams()
  const date          = searchParams.get('date') ?? format(new Date(), 'yyyy-MM-dd')
  const { slots, loading, refetch } = useSchedule(date)

  const [pendingOutput, setPendingOutput] = useState<IntakeOutput | null>(null)
  const [reserved,      setReserved]      = useState<ReservedSlot[]>([])

  useEffect(() => {
    fetch('/api/reserved')
      .then(r => r.json())
      .then(json => setReserved(json.data?.reservedSlots ?? []))
      .catch(() => {})
  }, [])

  const todayDow = ['sun','mon','tue','wed','thu','fri','sat'][new Date().getDay()]
  const todayReserved = reserved.filter(r => r.dayOfWeek === todayDow && r.isActive)

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 h-full animate-fade-in">
      {/* Left: Timeline */}
      <div className="space-y-4">
        <h2 className="font-serif text-xl text-ink">
          {date === format(new Date(), 'yyyy-MM-dd') ? 'Today' : date}
        </h2>
        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-12 bg-border/40 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : (
          <DayTimeline
            slots={slots}
            reservedSlots={todayReserved}
            onSlotDone={() => refetch()}
          />
        )}
      </div>

      {/* Right: Input */}
      <div className="space-y-5">
        <div className="bg-surface border border-border rounded-2xl p-5 space-y-3">
          <h3 className="font-serif text-lg text-ink">Add something</h3>
          <TaskInput onConfirm={output => setPendingOutput(output)} />
        </div>
      </div>

      {/* Confirm modal */}
      {pendingOutput && (
        <ConfirmModal
          output={pendingOutput}
          onClose={() => setPendingOutput(null)}
          onSaved={() => { setPendingOutput(null); refetch() }}
        />
      )}
    </div>
  )
}

export default function TodayPage() {
  return (
    <Suspense fallback={<div className="animate-pulse h-8 bg-border/40 rounded w-32" />}>
      <TodayContent />
    </Suspense>
  )
}
