'use client'

import { useState } from 'react'
import { Loader2, ArrowRight, Edit3, CalendarDays, Paperclip, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { TaskSource, IntakeOutput } from '@/types'
import { usePlannerStore } from '@/store/planner'

const sources: { value: TaskSource; label: string; icon: React.ReactNode }[] = [
  { value: 'text',     label: 'Text',     icon: <Edit3 size={13} />         },
  { value: 'ical',     label: 'Calendar', icon: <CalendarDays size={13} />  },
  { value: 'document', label: 'Document', icon: <Paperclip size={13} />     },
  { value: 'message',  label: 'Message',  icon: <MessageCircle size={13} /> },
]

interface TaskInputProps {
  onConfirm: (output: IntakeOutput) => void
}

export function TaskInput({ onConfirm }: TaskInputProps) {
  const [source,  setSource]  = useState<TaskSource>('text')
  const [raw,     setRaw]     = useState('')
  const [loading, setLoading] = useState(false)
  const [file,    setFile]    = useState<File | null>(null)

  const handleSubmit = async () => {
    if (!raw.trim() && !file) return
    setLoading(true)

    try {
      let intakeOutput: IntakeOutput | null = null

      if (source === 'document' && file) {
        const formData = new FormData()
        formData.append('file', file)
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
        const uploadJson = await uploadRes.json()
        if (uploadJson.error) throw new Error(String(uploadJson.error))
        intakeOutput = uploadJson.data.taskPreview as IntakeOutput
      } else {
        const res  = await fetch('/api/intake', {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({ raw, source }),
        })
        const json = await res.json()
        if (json.error) throw new Error(String(json.error))
        intakeOutput = json.data as IntakeOutput
      }

      if (intakeOutput) {
        onConfirm(intakeOutput)
        setRaw('')
        setFile(null)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const placeholders: Record<string, string> = {
    text:     "What do you need to do? Just type it naturally…",
    ical:     "Paste your Google Calendar / iCal subscription URL…",
    document: "Drop a PDF assignment brief or click to select…",
    message:  "Paste a forwarded message, tweet, or email…",
    manual:   "Enter task details…",
  }
  const placeholder = placeholders[source] ?? placeholders.text

  return (
    <div className="space-y-3">
      {/* Source toggle */}
      <div className="flex gap-1.5 p-1 bg-border/40 rounded-lg w-fit">
        {sources.map(s => (
          <button
            key={s.value}
            onClick={() => { setSource(s.value); setRaw(''); setFile(null) }}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              source === s.value
                ? 'bg-surface text-ink shadow-sm'
                : 'text-ink-muted hover:text-ink'
            )}
          >
            {s.icon}
            {s.label}
          </button>
        ))}
      </div>

      {/* Input area */}
      {source === 'document' ? (
        <div
          className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-accent transition-colors"
          onClick={() => document.getElementById('pdf-upload')?.click()}
          onDrop={e => { e.preventDefault(); setFile(e.dataTransfer.files[0] ?? null) }}
          onDragOver={e => e.preventDefault()}
        >
          <Paperclip className="mx-auto mb-2 text-ink-muted" size={20} />
          {file ? (
            <p className="text-sm text-ink">{file.name}</p>
          ) : (
            <p className="text-sm text-ink-muted">Drop a PDF or click to select</p>
          )}
          <input
            id="pdf-upload"
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={e => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
      ) : (
        <Textarea
          value={raw}
          onChange={e => setRaw(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="resize-none bg-surface border-border focus:border-accent transition-colors text-sm"
          onKeyDown={e => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit()
          }}
        />
      )}

      <Button
        onClick={handleSubmit}
        disabled={loading || (!raw.trim() && !file)}
        className="gap-2 bg-accent hover:bg-accent/90 text-white"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
        {loading ? 'Planning…' : 'Plan it →'}
      </Button>
    </div>
  )
}
