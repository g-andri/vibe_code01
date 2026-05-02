'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { CheckCircle, Circle, Trash2, ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Task } from '@/types'

interface TaskItemProps {
  task:       Task
  onUpdate?:  (id: string, updates: Partial<Task>) => void
  onDelete?:  (id: string) => void
  onSelect?:  (task: Task) => void
}

export function TaskItem({ task, onUpdate, onDelete, onSelect }: TaskItemProps) {
  const [hover, setHover] = useState(false)
  const isDone            = task.status === 'done'

  const handleToggle = () => {
    onUpdate?.(task.id, { status: isDone ? 'pending' : 'done' })
  }

  return (
    <div
      className={cn(
        'group flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer hover:border-accent/40',
        isDone ? 'border-border opacity-60' : 'border-border bg-surface',
        hover && 'shadow-sm'
      )}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => onSelect?.(task)}
    >
      {/* Checkbox */}
      <button
        onClick={e => { e.stopPropagation(); handleToggle() }}
        className={cn('shrink-0 transition-colors', isDone ? 'text-green' : 'text-ink-muted hover:text-green')}
      >
        {isDone ? <CheckCircle size={18} /> : <Circle size={18} />}
      </button>

      {/* Title + meta */}
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm font-medium truncate', isDone && 'line-through text-ink-muted')}>
          {task.title}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <Badge
            variant="outline"
            className={cn(
              'text-xs h-4 px-1.5',
              task.category === 'must_do' ? 'border-gold text-gold' : 'border-green text-green'
            )}
          >
            {task.category === 'must_do' ? 'must do' : 'want to do'}
          </Badge>

          {task.dueAt && (
            <span className="text-xs font-mono text-ink-muted">
              due {format(new Date(task.dueAt), 'MMM d')}
            </span>
          )}

          {task.estimatedMax && (
            <span className="text-xs font-mono text-ink-muted">
              ~{task.estimatedMin}–{task.estimatedMax}min
            </span>
          )}
        </div>
      </div>

      {/* Confidence bar */}
      {task.confidence !== undefined && (
        <div className="w-12 h-1.5 bg-border rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full',
              task.confidence > 0.7 ? 'bg-green' : task.confidence > 0.5 ? 'bg-gold' : 'bg-accent'
            )}
            style={{ width: `${task.confidence * 100}%` }}
          />
        </div>
      )}

      {/* Actions */}
      <div className={cn('flex items-center gap-1 transition-opacity', hover ? 'opacity-100' : 'opacity-0')}>
        <Button
          size="icon"
          variant="ghost"
          className="h-7 w-7 text-ink-muted hover:text-accent"
          onClick={e => { e.stopPropagation(); onDelete?.(task.id) }}
        >
          <Trash2 size={13} />
        </Button>
        <ChevronRight size={14} className="text-ink-muted" />
      </div>
    </div>
  )
}
