import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { runScheduler } from '@/agents'
import { format } from 'date-fns'

const CreateBodySchema = z.object({
  tasks: z.array(z.object({
    title:               z.string(),
    description:         z.string().optional(),
    category:            z.enum(['must_do', 'want_do']).default('must_do'),
    type:                z.enum(['study', 'work', 'leisure', 'appointment', 'other']).default('study'),
    estimatedMin:        z.number().optional(),
    estimatedMax:        z.number().optional(),
    confidence:          z.number().optional(),
    estimationReasoning: z.string().optional(),
    dueAt:               z.string().nullable().optional(),
    isRecurring:         z.boolean().default(false),
    recurrenceRule:      z.string().optional(),
    parentId:            z.string().optional(),
    source:              z.enum(['text', 'ical', 'document', 'message', 'manual']).default('text'),
    docUrl:              z.string().optional(),
    externalUid:         z.string().optional(),
  }))
})

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const body = await req.json().catch(() => null)
  const parsed = CreateBodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ data: null, error: parsed.error.flatten() }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()

  const rows = parsed.data.tasks.map(t => ({
    user_id:              user!.id,
    title:                t.title,
    description:          t.description,
    category:             t.category,
    type:                 t.type,
    status:               'pending' as const,
    estimated_min:        t.estimatedMin,
    estimated_max:        t.estimatedMax,
    confidence:           t.confidence,
    estimation_reasoning: t.estimationReasoning,
    due_at:               t.dueAt,
    is_recurring:         t.isRecurring,
    recurrence_rule:      t.recurrenceRule,
    parent_id:            t.parentId,
    source:               t.source,
    doc_url:              t.docUrl,
    external_uid:         t.externalUid,
  }))

  const { data: inserted, error } = await supabase
    .from('tasks')
    .insert(rows)
    .select('*')

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  // Trigger scheduler for today
  try {
    await runScheduler({ userId: user!.id, date: format(new Date(), 'yyyy-MM-dd'), triggerReason: 'task_created' })
  } catch { /* non-fatal */ }

  return NextResponse.json({ data: { tasks: inserted }, error: null }, { status: 201 })
}

export async function GET(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const { searchParams } = new URL(req.url)
  const status   = searchParams.get('status')
  const category = searchParams.get('category')
  const date     = searchParams.get('date')

  const supabase = createSupabaseServiceClient()
  let query = supabase.from('tasks').select('*').eq('user_id', user!.id)

  if (status)   query = query.eq('status', status)
  if (category) query = query.eq('category', category)
  if (date)     query = query.gte('due_at', date).lte('due_at', date + 'T23:59:59')

  query = query.order('created_at', { ascending: false })

  const { data, error } = await query
  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  return NextResponse.json({ data: { tasks: data }, error: null })
}
