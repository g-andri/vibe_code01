import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { getAnthropicClient, MODEL } from '@/lib/anthropic'
import { format } from 'date-fns'

export async function GET(req: NextRequest) {
  const { user, error: authError } = await requireAuth()
  if (authError) return authError

  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date') ?? format(new Date(), 'yyyy-MM-dd')

  const supabase = createSupabaseServiceClient()

  // Check if summary already exists
  const { data: existing } = await supabase
    .from('daily_summaries')
    .select('*')
    .eq('user_id', user!.id)
    .eq('date', date)
    .single()

  if (existing) {
    return NextResponse.json({ data: { summary: existing }, error: null })
  }

  // Generate new summary
  const [tasksRes, slotsRes] = await Promise.all([
    supabase.from('tasks').select('*').eq('user_id', user!.id).gte('due_at', date).lte('due_at', date + 'T23:59:59'),
    supabase.from('schedule_slots').select('*, task:tasks(title,status)').eq('user_id', user!.id).eq('date', date),
  ])

  const tasks = tasksRes.data ?? []
  const slots = slotsRes.data ?? []

  const tasksPlanned = slots.length
  const tasksDone    = tasks.filter((t: { status: string }) => t.status === 'done').length

  try {
    const client = getAnthropicClient()
    const response = await client.messages.create({
      model:      MODEL,
      max_tokens: 512,
      system:     `You are a supportive AI study planner. Generate a short, encouraging daily summary for a student. Be warm, specific, and honest. Under 3 sentences. Include a productivity score 0-10.

Output JSON: { "summaryText": string, "productivityScore": number }`,
      messages: [{
        role:    'user',
        content: `Date: ${date}
Tasks planned: ${tasksPlanned}
Tasks completed: ${tasksDone}
Task details: ${JSON.stringify(tasks.slice(0, 10).map((t: { title: string; status: string }) => ({ title: t.title, status: t.status })))}`,
      }],
    })

    const text = (response.content[0] as { type: string; text: string }).text.trim()
    const parsed = JSON.parse(text)

    const { data: summary, error } = await supabase
      .from('daily_summaries')
      .insert({
        user_id:            user!.id,
        date,
        summary_text:       parsed.summaryText,
        productivity_score: parsed.productivityScore,
        tasks_planned:      tasksPlanned,
        tasks_done:         tasksDone,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ data: { summary }, error: null })
  } catch (err) {
    return NextResponse.json({ data: null, error: String(err) }, { status: 500 })
  }
}
