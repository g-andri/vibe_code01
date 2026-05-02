'use client'

import { useEffect } from 'react'
import { usePlannerStore } from '@/store/planner'
import type { AgentName } from '@/types'

export function useAgentStatus() {
  const { agentStatus, setAgentStatus } = usePlannerStore()

  useEffect(() => {
    const evtSource = new EventSource('/api/agent-stream')

    evtSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.agent) {
          setAgentStatus({
            agent:     data.agent as AgentName,
            state:     data.state,
            message:   data.message,
            updatedAt: data.updatedAt,
          })
        }
      } catch { /* ignore parse errors */ }
    }

    evtSource.onerror = () => evtSource.close()

    return () => evtSource.close()
  }, [setAgentStatus])

  return agentStatus
}
