import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { runScheduler } from '@/agents'
import { format } from 'date-fns'

const CreateSchema = z.object({
  label:      z.string().min(1),
  dayOfWeek:  z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']),
  startTime:  z.string().regex(/^\d{2}:\d{2}$/),
  endTime:    z.string().regex(/^\d{2}:\d{2}$/),
})

export async function GET(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const supabase = createSupabaseServiceClient()
  const { data, error } = await supabase
    .from('reserved_slots')
    .select('*')
    .eq('user_id', user!.id)
    .order('day_of_week')

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })
  return NextResponse.json({ data: { reservedSlots: data }, error: null })
}

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const body = await req.json().catch(() => null)
  const parsed = CreateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ data: null, error: parsed.error.flatten() }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()
  const { data, error } = await supabase
    .from('reserved_slots')
    .insert({
      user_id:     user!.id,
      label:       parsed.data.label,
      day_of_week: parsed.data.dayOfWeek,
      start_time:  parsed.data.startTime,
      end_time:    parsed.data.endTime,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  try {
    await runScheduler({ userId: user!.id, date: format(new Date(), 'yyyy-MM-dd'), triggerReason: 'reserved_slot_changed' })
  } catch { /* non-fatal */ }

  return NextResponse.json({ data: { reservedSlot: data }, error: null }, { status: 201 })
}
