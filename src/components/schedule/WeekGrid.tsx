'use client'

import { useEffect, useState } from 'react'
import { format, addDays, startOfWeek } from 'date-fns'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { ScheduleSlot, EnergyLevel } from '@/types'

const ENERGY_ICONS: Record<EnergyLevel, string> = {
  low: '🔴', medium: '🟡', high: '🟢'
}

interface WeekGridProps {
  startDate?: Date
}

interface DayData {
  date:   string
  slots:  ScheduleSlot[]
  energy: EnergyLevel | null
  total:  number
}

export function WeekGrid({ startDate }: WeekGridProps) {
  const weekStart = startOfWeek(startDate ?? new Date(), { weekStartsOn: 1 })
  const days      = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const [dayData, setDayData] = useState<Record<string, DayData>>({})

  useEffect(() => {
    Promise.all(
      days.map(async d => {
        const dateStr = format(d, 'yyyy-MM-dd')
        const [slotsRes, energyRes] = await Promise.all([
          fetch(`/api/schedule?date=${dateStr}`).then(r => r.json()),
          fetch(`/api/energy?date=${dateStr}`).then(r => r.json()).catch(() => null),
        ])
        const slots  = slotsRes.data?.slots ?? []
        const energy = energyRes?.data?.log?.level ?? null
        const totalMins = slots.reduce((s: number, sl: ScheduleSlot) => {
          const [sh, sm] = sl.startTime.split(':').map(Number)
          const [eh, em] = sl.endTime.split(':').map(Number)
          return s + (eh * 60 + em - sh * 60 - sm)
        }, 0)
        return [dateStr, { date: dateStr, slots, energy, total: Math.round(totalMins / 60 * 10) / 10 }] as const
      })
    ).then(entries => setDayData(Object.fromEntries(entries)))
  }, [])

  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map(d => {
        const dateStr = format(d, 'yyyy-MM-dd')
        const data    = dayData[dateStr]
        const isToday = dateStr === format(new Date(), 'yyyy-MM-dd')

        return (
          <Link
            key={dateStr}
            href={`/today?date=${dateStr}`}
            className={cn(
              'border rounded-xl p-3 hover:border-accent transition-colors space-y-2',
              isToday ? 'border-accent bg-accent-light/30' : 'border-border bg-surface'
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-ink-muted uppercase">{format(d, 'EEE')}</p>
                <p className={cn('font-serif text-xl', isToday && 'text-accent')}>{format(d, 'd')}</p>
              </div>
              {data?.energy && <span title={data.energy}>{ENERGY_ICONS[data.energy]}</span>}
            </div>

            {data && data.total > 0 && (
              <p className="text-xs text-ink-muted">{data.total}h scheduled</p>
            )}

            <div className="space-y-0.5">
              {(data?.slots ?? []).slice(0, 4).map(slot => (
                <div
                  key={slot.id}
                  className={cn(
                    'text-xs truncate px-1.5 py-0.5 rounded',
                    slot.task?.category === 'must_do' ? 'bg-gold/15 text-gold' : 'bg-green/15 text-green'
                  )}
                >
                  {slot.task?.title ?? 'Task'}
                </div>
              ))}
              {(data?.slots?.length ?? 0) > 4 && (
                <p className="text-xs text-ink-muted">+{data!.slots.length - 4} more</p>
              )}
            </div>
          </Link>
        )
      })}
    </div>
  )
}
