'use client'

import { useAgentStatus } from '@/hooks/useAgentStatus'
import { cn } from '@/lib/utils'
import type { AgentName } from '@/types'

const AGENTS: AgentName[] = ['intake', 'estimation', 'scheduler', 'monitor', 'memory']

export function AgentStatusBar() {
  const statuses = useAgentStatus()

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-mono text-ink-muted uppercase tracking-wider">Agents</p>
      <div className="flex flex-wrap gap-1.5">
        {AGENTS.map(agent => {
          const status = statuses.find(s => s.agent === agent)
          const state  = status?.state ?? 'idle'
          return (
            <div
              key={agent}
              title={status?.message ?? agent}
              className={cn(
                'flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono',
                state === 'thinking' && 'bg-gold/10 text-gold',
                state === 'done'     && 'bg-green/10 text-green',
                state === 'error'    && 'bg-accent-light text-accent',
                state === 'idle'     && 'bg-border text-ink-muted',
              )}
            >
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  state === 'thinking' && 'bg-gold animate-pulse',
                  state === 'done'     && 'bg-green',
                  state === 'error'    && 'bg-accent',
                  state === 'idle'     && 'bg-ink-muted/40',
                )}
              />
              {agent}
            </div>
          )
        })}
      </div>
    </div>
  )
}
