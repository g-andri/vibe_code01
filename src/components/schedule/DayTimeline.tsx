'use client'

import { useRef, useEffect } from 'react'
import type { ScheduleSlot, ReservedSlot } from '@/types'
import { TimelineBlock } from './TimelineBlock'

const HOUR_HEIGHT = 60 // px per hour
const START_HOUR  = 7  // 07:00
const END_HOUR    = 23 // 23:00

function timeToPos(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return (h - START_HOUR + m / 60) * HOUR_HEIGHT
}

interface DayTimelineProps {
  slots:         ScheduleSlot[]
  reservedSlots: ReservedSlot[]
  onSlotDone?:   (slotId: string) => void
}

export function DayTimeline({ slots, reservedSlots, onSlotDone }: DayTimelineProps) {
  const nowRef  = useRef<HTMLDivElement>(null)
  const hours   = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i)
  const totalH  = hours.length * HOUR_HEIGHT

  const now      = new Date()
  const nowMins  = now.getHours() * 60 + now.getMinutes()
  const nowTop   = (now.getHours() - START_HOUR + now.getMinutes() / 60) * HOUR_HEIGHT

  // Scroll to current time on mount
  useEffect(() => {
    nowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [])

  return (
    <div className="overflow-y-auto" style={{ maxHeight: '70vh' }}>
      <div className="relative" style={{ height: totalH }}>
        {/* Hour grid lines */}
        {hours.map(h => (
          <div
            key={h}
            className="absolute left-0 right-0 border-t border-border/50 flex items-start"
            style={{ top: (h - START_HOUR) * HOUR_HEIGHT }}
          >
            <span className="w-14 text-xs font-mono text-ink-muted pr-2 -mt-2 text-right">
              {String(h).padStart(2, '0')}:00
            </span>
          </div>
        ))}

        {/* Reserved slots */}
        {reservedSlots.map(rs => {
          const top = timeToPos(rs.startTime)
          const bot = timeToPos(rs.endTime)
          return (
            <div
              key={rs.id}
              className="absolute left-16 right-2 bg-border/60 border border-border rounded-md px-2 py-1"
              style={{ top, height: Math.max(bot - top, 20) }}
            >
              <p className="text-xs text-ink-muted truncate">{rs.label}</p>
            </div>
          )
        })}

        {/* Schedule slots */}
        {slots.map(slot => {
          const top    = timeToPos(slot.startTime)
          const bottom = timeToPos(slot.endTime)
          return (
            <TimelineBlock
              key={slot.id}
              slot={slot}
              topPx={top}
              heightPx={bottom - top}
              onDone={onSlotDone}
            />
          )
        })}

        {/* Current time indicator */}
        {now.getHours() >= START_HOUR && now.getHours() <= END_HOUR && (
          <div
            ref={nowRef}
            className="absolute left-14 right-0 flex items-center pointer-events-none z-10"
            style={{ top: nowTop }}
          >
            <div className="w-2 h-2 rounded-full bg-accent" />
            <div className="flex-1 h-px bg-accent" />
          </div>
        )}
      </div>
    </div>
  )
}
