import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { runScheduler } from '@/agents'
import { format } from 'date-fns'

const UpdateBodySchema = z.object({
  title:               z.string().optional(),
  description:         z.string().optional(),
  category:            z.enum(['must_do', 'want_do']).optional(),
  type:                z.enum(['study', 'work', 'leisure', 'appointment', 'other']).optional(),
  status:              z.enum(['pending', 'scheduled', 'in_progress', 'done', 'deferred', 'cancelled']).optional(),
  estimatedMin:        z.number().optional(),
  estimatedMax:        z.number().optional(),
  dueAt:               z.string().nullable().optional(),
  actualMinutes:       z.number().optional(),
}).passthrough()

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const supabase = createSupabaseServiceClient()
  const { data, error } = await supabase
    .from('tasks')
    .select('*, subtasks:tasks!parent_id(*)')
    .eq('id', params.id)
    .eq('user_id', user!.id)
    .single()

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 404 })
  return NextResponse.json({ data: { task: data }, error: null })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const body = await req.json().catch(() => null)
  const parsed = UpdateBodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ data: null, error: parsed.error.flatten() }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()

  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (parsed.data.title !== undefined)         updateData.title        = parsed.data.title
  if (parsed.data.description !== undefined)   updateData.description  = parsed.data.description
  if (parsed.data.category !== undefined)      updateData.category     = parsed.data.category
  if (parsed.data.type !== undefined)          updateData.type         = parsed.data.type
  if (parsed.data.status !== undefined)        updateData.status       = parsed.data.status
  if (parsed.data.estimatedMin !== undefined)  updateData.estimated_min = parsed.data.estimatedMin
  if (parsed.data.estimatedMax !== undefined)  updateData.estimated_max = parsed.data.estimatedMax
  if (parsed.data.dueAt !== undefined)         updateData.due_at       = parsed.data.dueAt
  if (parsed.data.actualMinutes !== undefined) updateData.actual_minutes = parsed.data.actualMinutes

  const { data, error } = await supabase
    .from('tasks')
    .update(updateData)
    .eq('id', params.id)
    .eq('user_id', user!.id)
    .select()
    .single()

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  // Trigger replan if status changes
  if (parsed.data.status) {
    try {
      await runScheduler({ userId: user!.id, date: format(new Date(), 'yyyy-MM-dd'), triggerReason: 'task_updated' })
    } catch { /* non-fatal */ }
  }

  return NextResponse.json({ data: { task: data }, error: null })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const supabase = createSupabaseServiceClient()
  const { error } = await supabase
    .from('tasks')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', params.id)
    .eq('user_id', user!.id)

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  // Trigger replan
  try {
    await runScheduler({ userId: user!.id, date: format(new Date(), 'yyyy-MM-dd'), triggerReason: 'task_deleted' })
  } catch { /* non-fatal */ }

  return NextResponse.json({ data: { success: true }, error: null })
}
