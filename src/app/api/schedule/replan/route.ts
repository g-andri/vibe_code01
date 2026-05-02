import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { runScheduler } from '@/agents'

const BodySchema = z.object({
  date:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().default('manual_replan'),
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
    const result = await runScheduler({
      userId:        user!.id,
      date:          parsed.data.date,
      triggerReason: parsed.data.reason,
    })
    return NextResponse.json({ data: result, error: null })
  } catch (err) {
    return NextResponse.json({ data: null, error: String(err) }, { status: 500 })
  }
}
