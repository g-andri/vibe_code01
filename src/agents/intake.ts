import { z } from 'zod'
import { format } from 'date-fns'
import type { IntakeInput, IntakeOutput, TaskSource } from '@/types'
import { getAnthropicClient, MODEL } from '@/lib/anthropic'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import { downloadAndParseICal } from '@/lib/calendar'

export const IntakeInputSchema = z.object({
  raw:     z.string().min(1),
  userId:  z.string().uuid(),
  source:  z.enum(['text', 'ical', 'document', 'message', 'manual']),
  docText: z.string().optional(),
})

export const IntakeOutputSchema = z.object({
  tasks: z.array(z.object({
    title:       z.string(),
    category:    z.enum(['must_do', 'want_do']),
    type:        z.enum(['study', 'work', 'leisure', 'appointment', 'other']),
    estimatedMin: z.number().optional(),
    estimatedMax: z.number().optional(),
    dueAt:        z.string().nullable(),
    description:  z.string().optional(),
  })),
  needsConfirmation:      z.literal(true),
  confidence:             z.number().min(0).max(1),
  clarificationQuestion:  z.string().nullable(),
})

const SYSTEM_PROMPT = `You are the Intake Agent for a student AI planner.
Your ONLY job is to extract structured task data from user input.

Rules:
- Extract: title, estimated duration range (min/max minutes), due date, category (must_do or want_do), type (study/work/leisure/appointment/other)
- Return ONLY valid JSON matching the output schema. No markdown. No prose.
- If the input is a forwarded social message, set category = "want_do" and type = "appointment"
- If the deadline is unclear, set dueAt = null and include a clarificationQuestion
- Never invent deadlines. Never assume category.
- needsConfirmation is always true

Output JSON schema:
{
  "tasks": [{ "title": string, "category": string, "type": string, "estimatedMin": number, "estimatedMax": number, "dueAt": string|null, "description": string }],
  "needsConfirmation": true,
  "confidence": number (0–1),
  "clarificationQuestion": string|null
}`

export async function run(input: IntakeInput): Promise<IntakeOutput> {
  const validated = IntakeInputSchema.parse(input)
  const supabase  = createSupabaseServiceClient()
  const start     = Date.now()
  const today     = format(new Date(), 'yyyy-MM-dd')

  let userMessage = validated.raw

  // For iCal source: parse the URL first and provide structured context
  if (validated.source === 'ical') {
    try {
      const events = await downloadAndParseICal(validated.raw)
      const eventsText = events
        .slice(0, 20)
        .map(e => `- ${e.summary} on ${format(e.dtstart, 'yyyy-MM-dd HH:mm')} to ${format(e.dtend, 'HH:mm')}${e.description ? `: ${e.description}` : ''}`)
        .join('\n')
      userMessage = `Calendar events imported:\n${eventsText}\nToday is ${today}.`
    } catch {
      userMessage = `iCal URL: ${validated.raw}\nToday is ${today}.`
    }
  }

  // For document source: use pre-extracted text
  if (validated.source === 'document' && validated.docText) {
    userMessage = `Assignment/document content:\n${validated.docText.slice(0, 3000)}\n\nExtract the main task and break it into Pomodoro-sized subtasks (25 min each). Today is ${today}.`
  }

  // For message source: resolve relative dates
  if (validated.source === 'message') {
    userMessage = `${validated.raw}\n\nContext: today is ${today}. Resolve any relative dates (e.g. "Thursday") to absolute dates.`
  }

  // For text source: just add today's date for context
  if (validated.source === 'text') {
    userMessage = `${validated.raw}\n\nToday is ${today}.`
  }

  let output: IntakeOutput

  try {
    const client   = getAnthropicClient()
    const response = await client.messages.create({
      model:      MODEL,
      max_tokens: 2048,
      system:     SYSTEM_PROMPT,
      messages:   [{ role: 'user', content: userMessage }],
    })

    const text   = (response.content[0] as { type: string; text: string }).text.trim()
    const parsed = JSON.parse(text)
    output       = IntakeOutputSchema.parse(parsed) as IntakeOutput

    await supabase.from('agent_logs').insert({
      user_id:        validated.userId,
      agent:          'intake',
      input_summary:  `source=${validated.source} raw=${validated.raw.slice(0, 100)}`,
      output_summary: `${output.tasks.length} tasks extracted`,
      latency_ms:     Date.now() - start,
    })

    return output

  } catch (err) {
    await supabase.from('agent_logs').insert({
      user_id:    validated.userId,
      agent:      'intake',
      error:      String(err),
      latency_ms: Date.now() - start,
    }).catch(() => {})

    return {
      tasks:                [{ title: validated.raw, category: 'must_do', type: 'other', dueAt: undefined }],
      needsConfirmation:    true,
      confidence:           0.5,
      clarificationQuestion: 'Could not fully parse your input — please review the task details.',
    }
  }
}
