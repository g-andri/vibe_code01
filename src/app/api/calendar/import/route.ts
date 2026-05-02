import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { runIntakePipeline } from '@/agents'

const BodySchema = z.object({
  url: z.string().url(),
})

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const body = await req.json().catch(() => null)
  const parsed = BodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ data: null, error: parsed.error.flatten() }, { status: 400 })
  }

  try {
    const pipeline = await runIntakePipeline({
      raw:    parsed.data.url,
      userId: user!.id,
      source: 'ical',
    })

    // Auto-confirm and insert calendar events
    const supabase = createSupabaseServiceClient()
    const rows = pipeline.intake.tasks.map((t, i) => ({
      user_id:              user!.id,
      title:                t.title ?? 'Untitled event',
      description:          t.description,
      category:             t.category ?? 'must_do',
      type:                 t.type ?? 'appointment',
      status:               'pending' as const,
      estimated_min:        pipeline.estimations[i]?.estimatedMin ?? t.estimatedMin,
      estimated_max:        pipeline.estimations[i]?.estimatedMax ?? t.estimatedMax,
      confidence:           pipeline.estimations[i]?.confidence ?? t.confidence,
      due_at:               t.dueAt,
      source:               'ical' as const,
      external_uid:         t.externalUid,
    }))

    const { data: tasks, error } = await supabase.from('tasks').insert(rows).select()
    if (error) throw error

    return NextResponse.json({ data: { imported: tasks?.length ?? 0, tasks }, error: null })
  } catch (err) {
    return NextResponse.json({ data: null, error: String(err) }, { status: 500 })
  }
}
