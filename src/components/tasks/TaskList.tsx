'use client'

import { useState } from 'react'
import { useTasks } from '@/hooks/useTasks'
import { TaskItem } from './TaskItem'
import type { Task, TaskStatus, TaskCategory } from '@/types'
import { cn } from '@/lib/utils'

const FILTERS: { label: string; status?: TaskStatus; category?: TaskCategory }[] = [
  { label: 'All'       },
  { label: 'Must-Do',  category: 'must_do'  },
  { label: 'Want-Do',  category: 'want_do'  },
  { label: 'Done',     status:   'done'     },
  { label: 'Deferred', status:   'deferred' },
]

interface TaskListProps {
  onSelect?: (task: Task) => void
}

export function TaskList({ onSelect }: TaskListProps) {
  const [filterIdx, setFilterIdx] = useState(0)
  const filter = FILTERS[filterIdx]

  const { tasks, loading, updateTask, deleteTask } = useTasks({
    status:   filter.status,
    category: filter.category,
  })

  const grouped = {
    today:    tasks.filter(t => t.dueAt && t.dueAt.startsWith(new Date().toISOString().slice(0, 10))),
    thisWeek: tasks.filter(t => {
      if (!t.dueAt) return false
      const due = new Date(t.dueAt)
      const now = new Date()
      const inWeek = new Date(now); inWeek.setDate(now.getDate() + 7)
      return due > now && due <= inWeek
    }),
    later:    tasks.filter(t => {
      if (!t.dueAt) return false
      const due = new Date(t.dueAt)
      const inWeek = new Date(); inWeek.setDate(inWeek.getDate() + 7)
      return due > inWeek
    }),
    noDeadline: tasks.filter(t => !t.dueAt),
  }

  const groups: [string, Task[]][] = [
    ['Today',       grouped.today],
    ['This Week',   grouped.thisWeek],
    ['Later',       grouped.later],
    ['No Deadline', grouped.noDeadline],
  ]

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex gap-1 p-1 bg-border/40 rounded-lg w-fit">
        {FILTERS.map((f, i) => (
          <button
            key={f.label}
            onClick={() => setFilterIdx(i)}
            className={cn(
              'px-3 py-1.5 text-xs rounded-md font-medium transition-colors',
              filterIdx === i
                ? 'bg-surface text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-sm text-ink-muted">Loading tasks…</p>}

      {groups.map(([label, groupTasks]) =>
        groupTasks.length === 0 ? null : (
          <div key={label} className="space-y-2">
            <h3 className="text-xs font-mono text-ink-muted uppercase tracking-wider">{label}</h3>
            {groupTasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                onUpdate={updateTask}
                onDelete={deleteTask}
                onSelect={onSelect}
              />
            ))}
          </div>
        )
      )}

      {!loading && tasks.length === 0 && (
        <div className="text-center py-12 text-ink-muted">
          <p className="font-serif text-lg">All clear!</p>
          <p className="text-sm mt-1">No tasks here. Add one from the Today view.</p>
        </div>
      )}
    </div>
  )
}
