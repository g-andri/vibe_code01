'use client'

import { useState } from 'react'
import { TaskList } from '@/components/tasks/TaskList'
import { TaskRelationGraph } from '@/components/tasks/TaskRelationGraph'
import { PomodoroBreakdown } from '@/components/tasks/PomodoroBreakdown'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import { useTasks } from '@/hooks/useTasks'
import type { Task } from '@/types'
import { format } from 'date-fns'

export default function TasksPage() {
  const [selected, setSelected] = useState<Task | null>(null)
  const { tasks } = useTasks()

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <h2 className="font-serif text-2xl text-ink">All Tasks</h2>

      <TaskList onSelect={setSelected} />

      <TaskRelationGraph tasks={tasks} />

      {/* Task detail slide-over */}
      <Sheet open={!!selected} onOpenChange={open => !open && setSelected(null)}>
        <SheetContent className="bg-surface border-border overflow-y-auto">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="font-serif text-xl">{selected.title}</SheetTitle>
              </SheetHeader>

              <div className="mt-4 space-y-4">
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="outline" className="text-xs">
                    {selected.category === 'must_do' ? 'Must do' : 'Want to do'}
                  </Badge>
                  <Badge variant="outline" className="text-xs">{selected.type}</Badge>
                  <Badge variant="outline" className="text-xs">{selected.status}</Badge>
                </div>

                {selected.description && (
                  <p className="text-sm text-ink-muted">{selected.description}</p>
                )}

                {selected.dueAt && (
                  <p className="text-sm text-ink-muted">
                    Due: <strong className="text-ink">{format(new Date(selected.dueAt), 'PPP')}</strong>
                  </p>
                )}

                {selected.estimatedMax && (
                  <div className="space-y-1">
                    <p className="text-xs text-ink-muted">Estimated time</p>
                    <p className="font-mono text-sm">{selected.estimatedMin}–{selected.estimatedMax} min</p>
                    {selected.confidence !== undefined && (
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
                          <div className="h-full bg-green rounded-full" style={{ width: `${selected.confidence * 100}%` }} />
                        </div>
                        <span className="text-xs text-ink-muted">{Math.round(selected.confidence * 100)}%</span>
                      </div>
                    )}
                    {selected.estimationReasoning && (
                      <p className="text-xs text-ink-muted italic">{selected.estimationReasoning}</p>
                    )}
                  </div>
                )}

                {/* Pomodoro for tasks in progress or scheduled */}
                {(selected.status === 'scheduled' || selected.status === 'in_progress') && (
                  <div className="space-y-2">
                    <p className="text-xs font-mono text-ink-muted uppercase tracking-wider">Pomodoro timer</p>
                    <PomodoroBreakdown task={selected} />
                  </div>
                )}

                {/* Feedback form if done */}
                {selected.status === 'done' && selected.actualMinutes && (
                  <div className="bg-green/10 rounded-lg p-3 text-sm">
                    <p className="text-green font-medium">Completed in {selected.actualMinutes} min</p>
                    {selected.estimatedMax && (
                      <p className="text-xs text-ink-muted mt-0.5">
                        Estimated: {selected.estimatedMax} min
                        ({selected.actualMinutes < selected.estimatedMax ? 'faster than expected ✓' : 'took longer than expected'})
                      </p>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
