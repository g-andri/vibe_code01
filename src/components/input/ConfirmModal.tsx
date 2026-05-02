'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { IntakeOutput } from '@/types'
import { useToast } from '@/hooks/use-toast'
import { usePlannerStore } from '@/store/planner'

interface ConfirmTask {
  title?:               string
  category?:            string
  type?:                string
  estimatedMin?:        number
  estimatedMax?:        number
  confidence?:          number
  estimationReasoning?: string
  dueAt?:               string | null
  [key: string]:        unknown
}

interface ConfirmModalProps {
  output:  IntakeOutput | null
  onClose: () => void
  onSaved: () => void
}

const TASK_TYPES = ['study', 'work', 'leisure', 'appointment', 'other']

export function ConfirmModal({ output, onClose, onSaved }: ConfirmModalProps) {
  const [tasks,    setTasks]    = useState<ConfirmTask[]>((output?.tasks as ConfirmTask[]) ?? [])
  const [loading,  setLoading]  = useState(false)
  const [expanded, setExpanded] = useState<number[]>([])
  const { toast }           = useToast()
  const confirmPending      = usePlannerStore(s => s.confirmPending)

  if (!output) return null

  const toggleExpand = (i: number) => {
    setExpanded(prev =>
      prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
    )
  }

  const updateTask = (i: number, patch: Partial<ConfirmTask>) => {
    setTasks(prev => prev.map((t, idx) => idx === i ? { ...t, ...patch } : t))
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      const res  = await fetch('/api/tasks', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ tasks }),
      })
      const json = await res.json()
      if (json.error) throw new Error(String(json.error))

      confirmPending(json.data.tasks)
      toast({ title: 'Your schedule has been updated.' })
      onSaved()
      onClose()
    } catch (e) {
      toast({ title: 'Could not save tasks', description: String(e), variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto bg-surface">
        <DialogHeader>
          <DialogTitle className="font-serif text-xl">Here&apos;s what I understood</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {tasks.map((task, i) => {
            const isExpanded = expanded.includes(i)
            return (
              <div
                key={i}
                className="border border-border rounded-lg p-3 space-y-2.5 animate-slide-up"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {/* Title */}
                <Input
                  value={(task.title as string) ?? ''}
                  onChange={e => updateTask(i, { title: e.target.value })}
                  className="font-medium text-sm border-0 p-0 h-auto focus-visible:ring-0 bg-transparent"
                />

                {/* Category + Type */}
                <div className="flex gap-2">
                  <Select
                    value={(task.category as string) ?? 'must_do'}
                    onValueChange={v => updateTask(i, { category: v })}
                  >
                    <SelectTrigger className="h-7 text-xs w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="must_do">Must do</SelectItem>
                      <SelectItem value="want_do">Want to do</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select
                    value={(task.type as string) ?? 'study'}
                    onValueChange={v => updateTask(i, { type: v })}
                  >
                    <SelectTrigger className="h-7 text-xs w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_TYPES.map(t => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Estimation */}
                <div className="flex items-center gap-2 text-xs text-ink-muted">
                  <span>
                    Estimated:{' '}
                    <strong className="text-ink">
                      {task.estimatedMin ?? '?'}–{task.estimatedMax ?? '?'} min
                    </strong>
                  </span>
                  {task.confidence !== undefined && (
                    <Badge variant="outline" className="text-xs h-5">
                      {Math.round((task.confidence as number) * 100)}% confidence
                    </Badge>
                  )}
                </div>

                {/* Why reasoning */}
                {task.estimationReasoning && (
                  <button
                    onClick={() => toggleExpand(i)}
                    className="text-xs text-accent flex items-center gap-1"
                  >
                    Why? {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>
                )}
                {isExpanded && (
                  <p className="text-xs text-ink-muted italic bg-accent-light/50 rounded p-2">
                    {task.estimationReasoning as string}
                  </p>
                )}

                {/* Due date */}
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-ink-muted">Due:</span>
                  <Input
                    type="date"
                    value={(task.dueAt as string | undefined | null)?.slice(0, 10) ?? ''}
                    onChange={e => updateTask(i, { dueAt: e.target.value || null })}
                    className="h-7 text-xs w-36 border-border"
                  />
                </div>
              </div>
            )
          })}

          {/* Clarification question */}
          {output.clarificationQuestion && (
            <div className="flex items-start gap-2 p-3 bg-gold/10 rounded-lg">
              <AlertTriangle size={14} className="text-gold mt-0.5 shrink-0" />
              <p className="text-sm text-ink-muted">{output.clarificationQuestion}</p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={loading}
            className="bg-accent hover:bg-accent/90 text-white"
          >
            {loading ? 'Saving…' : 'Save & Schedule →'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
