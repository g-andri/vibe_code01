import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createSupabaseServerClient } from '@/lib/supabase-server'
import { runIntakePipeline } from '@/agents'

const BodySchema = z.object({
  raw:     z.string().min(1),
  source:  z.enum(['text', 'ical', 'document', 'message', 'manual']),
  docText: z.string().optional(),
})

export async function POST(req: NextRequest) {
  // Allow without auth for onboarding preview — use anon userId if not authed
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  const body = await req.json().catch(() => null)
  const parsed = BodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ data: null, error: parsed.error.flatten() }, { status: 400 })
  }

  const userId = user?.id ?? '00000000-0000-0000-0000-000000000000'

  try {
    const result = await runIntakePipeline({ ...parsed.data, userId })
    return NextResponse.json({ data: result.intake, error: null })
  } catch (err) {
    return NextResponse.json({ data: null, error: String(err) }, { status: 500 })
  }
}
