import { z } from 'zod'
import type { MonitorInput, MonitorOutput } from '@/types'
import { getAnthropicClient, MODEL } from '@/lib/anthropic'
import { createSupabaseServiceClient } from '@/lib/supabase-server'

export const MonitorInputSchema = z.object({
  userId:  z.string().uuid(),
  slotId:  z.string().uuid(),
  elapsed: z.number().nonnegative(),
})

export const MonitorOutputSchema = z.object({
  status:     z.enum(['on_track', 'overrun', 'done']),
  suggestion: z.string().nullable().optional(),
  reschedule: z.boolean().optional(),
})

const SYSTEM_PROMPT = `You are the Monitor Agent for a student AI planner.
A student is working on a task and has been doing so longer than estimated.

Your job is to generate a single, friendly, actionable suggestion.
- Be specific: name the task and suggest a concrete next step
- Offer to reschedule the remainder — never pressure
- Keep it under 2 sentences

Output JSON schema (return ONLY valid JSON, no markdown):
{
  "status": "on_track"|"overrun"|"done",
  "suggestion": string|null,
  "reschedule": boolean
}`

export async function run(input: MonitorInput): Promise<MonitorOutput> {
  const validated = MonitorInputSchema.parse(input)
  const supabase  = createSupabaseServiceClient()
  const start     = Date.now()

  try {
    // Fetch the slot and its task
    const { data: slot } = await supabase
      .from('schedule_slots')
      .select('*, task:tasks(*)')
      .eq('id', validated.slotId)
      .single()

    if (!slot) return { status: 'on_track' }

    const taskEstimatedMax = slot.task?.estimated_max ?? 60
    const overrunThreshold = taskEstimatedMax * 1.2

    // Below 20% overrun: no LLM call needed
    if (validated.elapsed <= overrunThreshold) {
      return { status: 'on_track' }
    }

    const taskTitle = slot.task?.title ?? 'your task'
    const overrunBy = Math.round(validated.elapsed - taskEstimatedMax)

    const client   = getAnthropicClient()
    const response = await client.messages.create({
      model:      MODEL,
      max_tokens: 256,
      system:     SYSTEM_PROMPT,
      messages:   [{
        role:    'user',
        content: `Task: "${taskTitle}"\nEstimated time: ${taskEstimatedMax} minutes\nElapsed time: ${validated.elapsed} minutes\nOverrun by: ${overrunBy} minutes`,
      }],
    })

    const text   = (response.content[0] as { type: string; text: string }).text.trim()
    const parsed = JSON.parse(text)
    const output = MonitorOutputSchema.parse(parsed) as MonitorOutput

    await supabase.from('agent_logs').insert({
      user_id:        validated.userId,
      agent:          'monitor',
      input_summary:  `slotId=${validated.slotId} elapsed=${validated.elapsed}`,
      output_summary: output.status,
      latency_ms:     Date.now() - start,
    })

    return output

  } catch (err) {
    await supabase.from('agent_logs').insert({
      user_id:    validated.userId,
      agent:      'monitor',
      error:      String(err),
      latency_ms: Date.now() - start,
    }).catch(() => {})

    return { status: 'on_track' }
  }
}
