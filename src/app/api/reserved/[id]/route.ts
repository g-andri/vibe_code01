import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { runScheduler } from '@/agents'
import { format } from 'date-fns'

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const supabase = createSupabaseServiceClient()
  const { error } = await supabase
    .from('reserved_slots')
    .delete()
    .eq('id', params.id)
    .eq('user_id', user!.id)

  if (error) return NextResponse.json({ data: null, error: error.message }, { status: 500 })

  try {
    await runScheduler({ userId: user!.id, date: format(new Date(), 'yyyy-MM-dd'), triggerReason: 'reserved_slot_deleted' })
  } catch { /* non-fatal */ }

  return NextResponse.json({ data: { success: true }, error: null })
}
