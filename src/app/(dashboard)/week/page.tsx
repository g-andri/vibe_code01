'use client'

import { useState } from 'react'
import { addWeeks, subWeeks, format, startOfWeek } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { WeekGrid } from '@/components/schedule/WeekGrid'

export default function WeekPage() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }))

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl text-ink">
          Week of {format(weekStart, 'MMMM d')}
        </h2>
        <div className="flex gap-1">
          <Button variant="outline" size="icon" onClick={() => setWeekStart(w => subWeeks(w, 1))}>
            <ChevronLeft size={16} />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))}>
            Today
          </Button>
          <Button variant="outline" size="icon" onClick={() => setWeekStart(w => addWeeks(w, 1))}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      <WeekGrid startDate={weekStart} />
    </div>
  )
}
