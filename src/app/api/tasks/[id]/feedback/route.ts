import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'

const FeedbackSchema = z.object({
  actualMinutes: z.number().int().positive(),
  difficulty:    z.number().int().min(1).max(5).optional(),
  notes:         z.string().optional(),
})

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const body = await req.json().catch(() => null)
  const parsed = FeedbackSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ data: null, error: parsed.error.flatten() }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()

  // Verify task belongs to user
  const { data: task } = await supabase
    .from('tasks')
    .select('id')
    .eq('id', params.id)
    .eq('user_id', user!.id)
    .single()

  if (!task) return NextResponse.json({ data: null, error: 'Task not found' }, { status: 404 })

  const { data: feedback, error } = await supabase
    .from('feedback')
    .insert({
      user_id:        user!.id,
      task_id:        params.id,
      actual_minutes: parsed.data.actualMinutes,
      difficulty:     parsed.data.difficulty,
      notes:          parsed.data.notes,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  // Update task actual_minutes and mark done
  await supabase
    .from('tasks')
    .update({
      actual_minutes: parsed.data.actualMinutes,
      status:         'done',
      updated_at:     new Date().toISOString(),
    })
    .eq('id', params.id)

  return NextResponse.json({ data: { feedback }, error: null }, { status: 201 })
}
