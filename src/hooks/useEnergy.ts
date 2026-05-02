'use client'

import { useState, useCallback } from 'react'
import type { EnergyLevel } from '@/types'
import { usePlannerStore } from '@/store/planner'
import { useToast } from './use-toast'

export function useEnergy() {
  const { energy, setEnergy } = usePlannerStore()
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const updateEnergy = useCallback(async (level: EnergyLevel) => {
    setLoading(true)
    try {
      const res  = await fetch('/api/energy', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ level }),
      })
      const json = await res.json()
      if (json.error) throw new Error(String(json.error))
      setEnergy(level)
      toast({ title: 'Schedule adjusted for your energy level.', duration: 3000 })
    } catch (e) {
      toast({ title: 'Could not update energy', description: String(e), variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }, [setEnergy, toast])

  return { energy, loading, updateEnergy }
}
