'use client'

import { useEnergy } from '@/hooks/useEnergy'
import { cn } from '@/lib/utils'
import type { EnergyLevel } from '@/types'

const levels: { value: EnergyLevel; label: string; emoji: string; color: string }[] = [
  { value: 'low',    label: 'Low',    emoji: '🔴', color: 'border-accent bg-accent-light text-accent'    },
  { value: 'medium', label: 'Med',    emoji: '🟡', color: 'border-gold bg-gold/10 text-gold'             },
  { value: 'high',   label: 'High',   emoji: '🟢', color: 'border-green bg-green/10 text-green'          },
]

export function EnergySelector() {
  const { energy, loading, updateEnergy } = useEnergy()

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-mono text-ink-muted uppercase tracking-wider">Energy</p>
      <div className="flex gap-1.5">
        {levels.map(({ value, label, emoji, color }) => (
          <button
            key={value}
            disabled={loading}
            onClick={() => updateEnergy(value)}
            className={cn(
              'flex-1 py-1.5 text-xs rounded-md border transition-all',
              energy === value
                ? cn('font-medium', color)
                : 'border-border text-ink-muted hover:border-ink-muted'
            )}
          >
            {emoji} {label}
          </button>
        ))}
      </div>
    </div>
  )
}
