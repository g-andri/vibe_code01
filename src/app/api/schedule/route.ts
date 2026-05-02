import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { format } from 'date-fns'

export async function GET(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date') ?? format(new Date(), 'yyyy-MM-dd')

  const supabase = createSupabaseServiceClient()
  const { data, error } = await supabase
    .from('schedule_slots')
    .select('*, task:tasks(*)')
    .eq('user_id', user!.id)
    .eq('date', date)
    .order('start_time')

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  return NextResponse.json({ data: { slots: data }, error: null })
}
