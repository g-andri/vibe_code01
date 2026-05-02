'use client'

import { useState } from 'react'
import { CheckCircle, Clock, RefreshCw } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { ScheduleSlot } from '@/types'
import { useToast } from '@/hooks/use-toast'

interface TimelineBlockProps {
  slot:      ScheduleSlot
  topPx:     number
  heightPx:  number
  onDone?:   (slotId: string) => void
}

export function TimelineBlock({ slot, topPx, heightPx, onDone }: TimelineBlockProps) {
  const task = slot.task
  const [open, setOpen] = useState(false)
  const { toast } = useToast()

  const isMustDo    = task?.category === 'must_do'
  const isBreak     = slot.isBreak
  const isDone      = task?.status === 'done'

  const handleMarkDone = async () => {
    try {
      await fetch(`/api/tasks/${slot.taskId}`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ status: 'done' }),
      })
      toast({ title: `"${task?.title}" marked as done!` })
      onDone?.(slot.id)
      setOpen(false)
    } catch {
      toast({ title: 'Could not mark as done', variant: 'destructive' })
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div
          className={cn(
            'absolute left-16 right-2 rounded-md px-2 py-1 cursor-pointer transition-shadow hover:shadow-md overflow-hidden',
            isBreak   && 'bg-border/60 border border-border',
            !isBreak && isMustDo  && 'bg-gold/10 border-l-2 border-l-gold',
            !isBreak && !isMustDo && 'bg-green/10 border-l-2 border-l-green',
            isDone && 'opacity-50',
          )}
          style={{ top: topPx, height: Math.max(heightPx, 24) }}
        >
          <p className={cn(
            'text-xs font-medium leading-tight truncate',
            isBreak ? 'text-ink-muted' : isMustDo ? 'text-gold' : 'text-green'
          )}>
            {isBreak ? '— break —' : task?.title ?? 'Task'}
          </p>
          {heightPx > 32 && (
            <p className="text-xs text-ink-muted font-mono">
              {slot.startTime} – {slot.endTime}
            </p>
          )}
        </div>
      </PopoverTrigger>

      <PopoverContent className="w-64 p-3 space-y-3 bg-surface border-border">
        <div>
          <p className="font-medium text-sm text-ink">{task?.title}</p>
          {task?.description && <p className="text-xs text-ink-muted mt-1">{task.description}</p>}
          <p className="text-xs font-mono text-ink-muted mt-1">
            <Clock size={10} className="inline mr-1" />
            {slot.startTime} – {slot.endTime}
            {task?.estimatedMax && ` · ~${task.estimatedMax}min`}
          </p>
        </div>
        {!isDone && !isBreak && (
          <div className="flex gap-2">
            <Button size="sm" className="flex-1 gap-1 bg-green hover:bg-green/90 text-white" onClick={handleMarkDone}>
              <CheckCircle size={12} /> Done
            </Button>
            <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => setOpen(false)}>
              <RefreshCw size={12} /> Reschedule
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
