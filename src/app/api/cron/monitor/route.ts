import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { run as runMonitor } from '@/agents/monitor'
import { format } from 'date-fns'

// Called by Vercel Cron every 5 minutes
export async function GET(req: NextRequest) {
  // Verify cron secret
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createSupabaseServiceClient()
  const today    = format(new Date(), 'yyyy-MM-dd')
  const now      = new Date()
  const nowTime  = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  // Find all active slots whose start_time <= now and end_time >= now
  const { data: activeSlots } = await supabase
    .from('schedule_slots')
    .select('*, task:tasks(user_id, estimated_max, title)')
    .eq('date', today)
    .lte('start_time', nowTime)
    .gte('end_time', nowTime)

  if (!activeSlots || activeSlots.length === 0) {
    return NextResponse.json({ checked: 0 })
  }

  let overrunCount = 0
  for (const slot of activeSlots) {
    const [sh, sm] = slot.start_time.split(':').map(Number)
    const slotStart = sh * 60 + sm
    const nowMins   = now.getHours() * 60 + now.getMinutes()
    const elapsed   = nowMins - slotStart

    try {
      const result = await runMonitor({
        userId:  slot.task?.user_id ?? '',
        slotId:  slot.id,
        elapsed,
      })
      if (result.status === 'overrun') overrunCount++
    } catch { /* continue */ }
  }

  return NextResponse.json({ checked: activeSlots.length, overruns: overrunCount })
}
