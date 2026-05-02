import { z } from 'zod'
import type { EstimationInput, EstimationOutput } from '@/types'
import { getAnthropicClient, MODEL } from '@/lib/anthropic'
import { createSupabaseServiceClient } from '@/lib/supabase-server'
import * as memoryAgent from './memory'

export const EstimationInputSchema = z.object({
  task: z.object({
    title:       z.string(),
    type:        z.enum(['study', 'work', 'leisure', 'appointment', 'other']).optional(),
    description: z.string().optional(),
  }),
  userId:  z.string().uuid(),
  docText: z.string().optional(),
})

export const EstimationOutputSchema = z.object({
  estimatedMin: z.number().int().positive(),
  estimatedMax: z.number().int().positive(),
  confidence:   z.number().min(0).max(1),
  breakdown:    z.array(z.object({ title: z.string(), minutes: z.number() })),
  reasoning:    z.string(),
})

const SYSTEM_PROMPT = `You are the Estimation Agent for a student AI planner.
Your job is to predict how long a task will take.

Context you will receive:
- Task details (title, type, description, any document text)
- User's historical average for this task type (from Memory Agent)
- User's adjustment factor based on past feedback

Rules:
- Return a min/max range in minutes, not a single point estimate
- Confidence: 0.5 = no history, 0.8 = 5+ similar tasks, 0.95 = 20+ similar tasks
- If document text is provided, estimate based on word count and complexity
- Break any task over 90 minutes into Pomodoro subtasks (25 min work + 5 min break)
- reasoning must be plain English, 1–2 sentences, shown directly to the student

Output JSON schema (return ONLY valid JSON, no markdown):
{
  "estimatedMin": number,
  "estimatedMax": number,
  "confidence": number,
  "breakdown": [{ "title": string, "minutes": number }],
  "reasoning": string
}`

export async function run(input: EstimationInput): Promise<EstimationOutput> {
  const validated = EstimationInputSchema.parse(input)
  const supabase  = createSupabaseServiceClient()
  const start     = Date.now()

  const taskType = (validated.task.type ?? 'other') as Parameters<typeof memoryAgent.run>[0]['taskType']
  const memory   = await memoryAgent.run({ userId: validated.userId, taskType })

  const userMessage = [
    `Task: ${validated.task.title}`,
    validated.task.description ? `Description: ${validated.task.description}` : '',
    `Type: ${taskType}`,
    memory.sampleSize >= 2
      ? `Historical average for this task type: ${memory.averageMinutes?.toFixed(0)} minutes (${memory.sampleSize} samples)`
      : 'No historical data available — use conservative defaults.',
    memory.sampleSize >= 2
      ? `Adjustment factor (actual/estimated): ${memory.adjustmentFactor.toFixed(2)}`
      : '',
    validated.docText
      ? `Document text (first 2000 chars): ${validated.docText.slice(0, 2000)}`
      : '',
  ]
    .filter(Boolean)
    .join('\n')

  let output: EstimationOutput

  try {
    const client   = getAnthropicClient()
    const response = await client.messages.create({
      model:      MODEL,
      max_tokens: 1024,
      system:     SYSTEM_PROMPT,
      messages:   [{ role: 'user', content: userMessage }],
    })

    const text   = (response.content[0] as { type: string; text: string }).text.trim()
    const parsed = JSON.parse(text)
    output       = EstimationOutputSchema.parse(parsed) as EstimationOutput

    await supabase.from('agent_logs').insert({
      user_id:        validated.userId,
      agent:          'estimation',
      input_summary:  `task=${validated.task.title}`,
      output_summary: `${output.estimatedMin}–${output.estimatedMax}min conf=${output.confidence}`,
      latency_ms:     Date.now() - start,
    })

    return output

  } catch (err) {
    await supabase.from('agent_logs').insert({
      user_id:    validated.userId,
      agent:      'estimation',
      error:      String(err),
      latency_ms: Date.now() - start,
    }).catch(() => {})

    return {
      estimatedMin: 30,
      estimatedMax: 60,
      confidence:   0.5,
      breakdown:    [{ title: validated.task.title, minutes: 45 }],
      reasoning:    'Could not estimate automatically — defaulting to 30–60 minutes.',
    }
  }
}
