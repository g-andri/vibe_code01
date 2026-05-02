'use client'

import { useState, useEffect, useCallback } from 'react'
import { format } from 'date-fns'
import type { ScheduleSlot } from '@/types'
import { usePlannerStore } from '@/store/planner'

export function useSchedule(date?: string) {
  const targetDate = date ?? format(new Date(), 'yyyy-MM-dd')
  const { slots, setSlots } = usePlannerStore()
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const fetchSlots = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res  = await fetch(`/api/schedule?date=${targetDate}`)
      const json = await res.json()
      if (json.error) throw new Error(json.error)
      setSlots(json.data.slots)
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }, [targetDate, setSlots])

  useEffect(() => { fetchSlots() }, [fetchSlots])

  const replan = useCallback(async () => {
    setLoading(true)
    try {
      await fetch('/api/schedule/replan', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ date: targetDate, reason: 'manual' }),
      })
      await fetchSlots()
    } finally {
      setLoading(false)
    }
  }, [targetDate, fetchSlots])

  const daySlots = slots.filter(s => s.date === targetDate)

  return { slots: daySlots, loading, error, refetch: fetchSlots, replan }
}
