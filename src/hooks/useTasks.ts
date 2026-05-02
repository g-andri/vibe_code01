'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Task } from '@/types'
import { usePlannerStore } from '@/store/planner'

interface UseTasksOptions {
  status?:   string
  category?: string
}

export function useTasks(options: UseTasksOptions = {}) {
  const { tasks, setTasks } = usePlannerStore()
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (options.status)   params.set('status', options.status)
      if (options.category) params.set('category', options.category)
      const res  = await fetch(`/api/tasks?${params}`)
      const json = await res.json()
      if (json.error) throw new Error(JSON.stringify(json.error))
      setTasks(json.data.tasks)
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }, [options.status, options.category, setTasks])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const updateTask = useCallback(async (id: string, updates: Partial<Task>) => {
    const res  = await fetch(`/api/tasks/${id}`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(updates),
    })
    const json = await res.json()
    if (json.error) throw new Error(String(json.error))
    // Optimistic update
    setTasks(tasks.map(t => t.id === id ? { ...t, ...updates } : t))
    return json.data.task
  }, [tasks, setTasks])

  const deleteTask = useCallback(async (id: string) => {
    await fetch(`/api/tasks/${id}`, { method: 'DELETE' })
    setTasks(tasks.filter(t => t.id !== id))
  }, [tasks, setTasks])

  return { tasks, loading, error, refetch: fetchTasks, updateTask, deleteTask }
}
