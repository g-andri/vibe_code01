import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { runScheduler } from '@/agents'
import { format } from 'date-fns'

const BodySchema = z.object({
  level: z.enum(['low', 'medium', 'high']),
})

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const body = await req.json().catch(() => null)
  const parsed = BodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ data: null, error: parsed.error.flatten() }, { status: 400 })
  }

  const supabase = createSupabaseServiceClient()
  const today    = format(new Date(), 'yyyy-MM-dd')

  const { data, error } = await supabase
    .from('energy_logs')
    .upsert({ user_id: user!.id, date: today, level: parsed.data.level, set_at: new Date().toISOString() },
             { onConflict: 'user_id,date' })
    .select()
    .single()

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  // Trigger replan
  try {
    await runScheduler({ userId: user!.id, date: today, triggerReason: 'energy_updated' })
  } catch { /* non-fatal */ }

  return NextResponse.json({ data: { log: data }, error: null })
}
