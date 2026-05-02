'use client'

import { useEffect, useState } from 'react'
import { format, subDays } from 'date-fns'
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from 'recharts'

interface ChartPoint {
  date:     string
  planned:  number
  done:     number
}

export function ProductivityChart() {
  const [data, setData] = useState<ChartPoint[]>([])

  useEffect(() => {
    const days  = Array.from({ length: 14 }, (_, i) => subDays(new Date(), 13 - i))
    Promise.all(
      days.map(d => {
        const date = format(d, 'yyyy-MM-dd')
        return fetch(`/api/summary?date=${date}`)
          .then(r => r.json())
          .then(json => ({
            date:    format(d, 'MMM d'),
            planned: json.data?.summary?.tasks_planned ?? 0,
            done:    json.data?.summary?.tasks_done    ?? 0,
          }))
          .catch(() => ({ date: format(d, 'MMM d'), planned: 0, done: 0 }))
      })
    ).then(setData)
  }, [])

  return (
    <div className="bg-surface border border-border rounded-xl p-5 space-y-3">
      <h3 className="font-serif text-lg text-ink">Last 14 days</h3>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2DDD7" />
          <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8A837A' }} />
          <YAxis tick={{ fontSize: 10, fill: '#8A837A' }} allowDecimals={false} />
          <Tooltip
            contentStyle={{ background: '#fff', border: '1px solid #E2DDD7', borderRadius: 8, fontSize: 12 }}
          />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="planned" name="Planned" fill="#B5860D" radius={[3,3,0,0]} />
          <Bar dataKey="done"    name="Done"    fill="#2D6A4F" radius={[3,3,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
