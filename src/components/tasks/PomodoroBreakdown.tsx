'use client'

import { useState, useEffect, useRef } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Task } from '@/types'

interface PomodoroBreakdownProps {
  task: Task
}

const WORK_SECONDS  = 25 * 60
const BREAK_SECONDS = 5  * 60

export function PomodoroBreakdown({ task }: PomodoroBreakdownProps) {
  const subtasks   = task.subtasks ?? []
  const [current,  setCurrent]  = useState(0)
  const [seconds,  setSeconds]  = useState(WORK_SECONDS)
  const [running,  setRunning]  = useState(false)
  const [isBreak,  setIsBreak]  = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval>>()

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds(s => {
          if (s <= 1) {
            if (isBreak) {
              setIsBreak(false)
              setCurrent(c => Math.min(c + 1, subtasks.length - 1))
              return WORK_SECONDS
            } else {
              setIsBreak(true)
              return BREAK_SECONDS
            }
          }
          return s - 1
        })
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [running, isBreak, subtasks.length])

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0')
  const secs = String(seconds % 60).padStart(2, '0')

  return (
    <div className="space-y-3">
      {/* Timer */}
      <div className={cn('rounded-xl p-4 text-center', isBreak ? 'bg-green/10' : 'bg-accent-light')}>
        <p className="text-xs font-mono text-ink-muted mb-1">
          {isBreak ? 'Break' : `Pomodoro ${current + 1}${subtasks[current] ? ` — ${subtasks[current].title}` : ''}`}
        </p>
        <p className="text-4xl font-mono font-bold text-ink">{mins}:{secs}</p>
        <div className="flex justify-center gap-2 mt-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setRunning(r => !r)}
            className="gap-1"
          >
            {running ? <Pause size={13} /> : <Play size={13} />}
            {running ? 'Pause' : 'Start'}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => { setRunning(false); setSeconds(WORK_SECONDS); setIsBreak(false); setCurrent(0) }}
          >
            <RotateCcw size={13} />
          </Button>
        </div>
      </div>

      {/* Subtask list */}
      {subtasks.length > 0 && (
        <div className="space-y-1.5">
          {subtasks.map((sub, i) => (
            <div
              key={sub.id}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-lg text-sm',
                i === current && !isBreak ? 'bg-accent-light text-accent' : 'text-ink-muted',
                i < current && 'line-through opacity-50'
              )}
            >
              <div className={cn('w-1.5 h-1.5 rounded-full', i < current ? 'bg-green' : i === current ? 'bg-accent' : 'bg-border')} />
              {sub.title}
              {sub.estimatedMax && <span className="ml-auto font-mono text-xs">{sub.estimatedMax}m</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
