import { z } from 'zod'
import type { MemoryInput, MemoryOutput, Feedback } from '@/types'
import { createSupabaseServiceClient } from '@/lib/supabase-server'

export const MemoryInputSchema = z.object({
  userId:   z.string().uuid(),
  taskType: z.enum(['study', 'work', 'leisure', 'appointment', 'other']),
})

export const MemoryOutputSchema = z.object({
  averageMinutes:   z.number().nullable(),
  sampleSize:       z.number().int().nonnegative(),
  adjustmentFactor: z.number(),
  recentFeedback:   z.array(z.any()),
})

export async function run(input: MemoryInput): Promise<MemoryOutput> {
  const validated = MemoryInputSchema.parse(input)
  const supabase  = createSupabaseServiceClient()
  const start     = Date.now()

  try {
    // Query feedback joined with tasks for this user+type
    const { data: feedbackRows, error } = await supabase
      .from('feedback')
      .select(`
        *,
        task:tasks!inner(estimated_max, type)
      `)
      .eq('user_id', validated.userId)
      .eq('task.type', validated.taskType)
      .order('created_at', { ascending: false })

    if (error) throw error

    const rows = feedbackRows ?? []

    if (rows.length < 2) {
      return MemoryOutputSchema.parse({
        averageMinutes:   null,
        sampleSize:       0,
        adjustmentFactor: 1.0,
        recentFeedback:   [],
      }) as MemoryOutput
    }

    const totalActual     = rows.reduce((s: number, r: { actual_minutes: number }) => s + r.actual_minutes, 0)
    const totalEstimated  = rows.reduce((s: number, r: { task: { estimated_max: number } }) => s + (r.task?.estimated_max ?? 60), 0)
    const averageActual   = totalActual / rows.length
    const averageEst      = totalEstimated / rows.length
    const adjustmentFactor = averageEst > 0 ? averageActual / averageEst : 1.0

    const recentFeedback: Feedback[] = rows.slice(0, 5).map((r: Record<string, unknown>) => ({
      id:            r.id as string,
      userId:        r.user_id as string,
      taskId:        r.task_id as string,
      actualMinutes: r.actual_minutes as number,
      difficulty:    r.difficulty as number | undefined,
      notes:         r.notes as string | undefined,
      createdAt:     r.created_at as string,
    }))

    await supabase.from('agent_logs').insert({
      user_id:        validated.userId,
      agent:          'memory',
      input_summary:  `taskType=${validated.taskType}`,
      output_summary: `sampleSize=${rows.length} adj=${adjustmentFactor.toFixed(2)}`,
      latency_ms:     Date.now() - start,
    })

    return MemoryOutputSchema.parse({
      averageMinutes:   averageActual,
      sampleSize:       rows.length,
      adjustmentFactor: parseFloat(adjustmentFactor.toFixed(3)),
      recentFeedback,
    }) as MemoryOutput

  } catch (err) {
    await supabase.from('agent_logs').insert({
      user_id:    validated.userId,
      agent:      'memory',
      error:      String(err),
      latency_ms: Date.now() - start,
    }).catch(() => {})

    return {
      averageMinutes:   null,
      sampleSize:       0,
      adjustmentFactor: 1.0,
      recentFeedback:   [],
    }
  }
}
