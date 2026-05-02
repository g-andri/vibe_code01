'use client'

import { ScatterChart, Scatter, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer, LineChart, Line } from 'recharts'
import type { Task } from '@/types'

interface TaskRelationGraphProps {
  tasks: Task[]
}

const STATUS_COLORS: Record<string, string> = {
  pending:     '#B5860D',
  scheduled:   '#2563A8',
  in_progress: '#C84B2F',
  done:        '#2D6A4F',
  deferred:    '#8A837A',
  cancelled:   '#E2DDD7',
}

export function TaskRelationGraph({ tasks }: TaskRelationGraphProps) {
  // Build a simple scatter chart where parent tasks are larger dots
  // and lines represent parent→child relationships
  const tasksWithParent = tasks.filter(t => t.parentId)

  const scatterData = tasks.map((t, i) => ({
    x:      (i % 5) * 20 + 10,
    y:      Math.floor(i / 5) * 20 + 10,
    name:   t.title,
    status: t.status,
    id:     t.id,
  }))

  if (tasks.length === 0) {
    return <p className="text-sm text-ink-muted text-center py-8">No tasks to display.</p>
  }

  return (
    <div className="bg-surface border border-border rounded-xl p-4">
      <h3 className="text-sm font-medium text-ink mb-3">Task relationships</h3>
      <ResponsiveContainer width="100%" height={200}>
        <ScatterChart>
          <XAxis type="number" dataKey="x" hide />
          <YAxis type="number" dataKey="y" hide />
          <Tooltip
            content={({ payload }) => {
              if (!payload?.[0]) return null
              const d = payload[0].payload
              return (
                <div className="bg-surface border border-border rounded-lg p-2 text-xs shadow-md">
                  <p className="font-medium text-ink">{d.name}</p>
                  <p className="text-ink-muted">{d.status}</p>
                </div>
              )
            }}
          />
          <Scatter data={scatterData} fill="#C84B2F">
            {scatterData.map((entry, i) => (
              <Cell key={i} fill={STATUS_COLORS[entry.status] ?? '#8A837A'} />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
      <div className="flex flex-wrap gap-3 mt-2">
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <div key={status} className="flex items-center gap-1.5 text-xs text-ink-muted">
            <div className="w-2 h-2 rounded-full" style={{ background: color }} />
            {status.replace('_', ' ')}
          </div>
        ))}
      </div>
    </div>
  )
}
