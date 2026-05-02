import { z } from 'zod'
import { format, parse, addMinutes, isAfter } from 'date-fns'
import type { SchedulerInput, SchedulerOutput, ScheduleSlot, Task, DayOfWeek, EnergyLevel } from '@/types'
import { createSupabaseServiceClient } from '@/lib/supabase-server'

export const SchedulerInputSchema = z.object({
  userId:        z.string().uuid(),
  date:          z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  triggerReason: z.string(),
})

function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function getDayOfWeek(dateStr: string): DayOfWeek {
  const days: DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
  const d = parse(dateStr, 'yyyy-MM-dd', new Date())
  return days[d.getDay()]
}

type FreeBlock = { start: number; end: number }

function getPriority(t: Record<string, unknown>, today: string, in3Days: string, in7Days: string): number {
  const due = t.due_at as string | null
  if (t.category === 'must_do') {
    if (due && due.slice(0, 10) <= today)   return 1
    if (due && due.slice(0, 10) <= in3Days) return 2
    if (due && due.slice(0, 10) <= in7Days) return 3
    return 4
  }
  return 5
}

export async function run(input: SchedulerInput): Promise<SchedulerOutput> {
  const validated = SchedulerInputSchema.parse(input)
  const supabase  = createSupabaseServiceClient()
  const start     = Date.now()

  try {
    // 1. Load data
    const dow = getDayOfWeek(validated.date)

    const [profileRes, reservedRes, energyRes, tasksRes] = await Promise.all([
      supabase.from('user_profiles').select('weekly_template').eq('id', validated.userId).single(),
      supabase.from('reserved_slots').select('*').eq('user_id', validated.userId).eq('day_of_week', dow).eq('is_active', true),
      supabase.from('energy_logs').select('level').eq('user_id', validated.userId).eq('date', validated.date).maybeSingle(),
      supabase.from('tasks')
        .select('*')
        .eq('user_id', validated.userId)
        .in('status', ['pending', 'scheduled'])
        .not('estimated_max', 'is', null)
    ])

    const profile       = profileRes.data
    const reservedSlots = reservedRes.data ?? []
    const energyLevel   = (energyRes.data?.level ?? 'medium') as EnergyLevel
    const allTasks      = (tasksRes.data ?? []) as Record<string, unknown>[]

    const template      = profile?.weekly_template as Record<string, { start: string; end: string; available: boolean }> | undefined
    const dayTemplate   = template?.[dow] ?? { start: '08:00', end: '22:00', available: true }

    if (!dayTemplate.available) {
      return { slots: [], displacedTasks: [], warnings: [`${validated.date} is not an available day.`] }
    }

    // 2. Build free-time map
    const dayStart = timeToMinutes(dayTemplate.start)
    const dayEnd   = timeToMinutes(dayTemplate.end)

    let freeBlocks: FreeBlock[] = [{ start: dayStart, end: dayEnd }]

    // Remove reserved slots
    for (const rs of reservedSlots) {
      const rsStart = timeToMinutes(rs.start_time)
      const rsEnd   = timeToMinutes(rs.end_time)
      freeBlocks = subtractBlock(freeBlocks, rsStart, rsEnd)
    }

    // Remove iCal/appointment tasks already scheduled today (treated as fixed)
    const appointmentTasks = allTasks.filter(t => t.type === 'appointment')
    for (const apt of appointmentTasks) {
      if (apt.due_at) {
        const aptDate = (apt.due_at as string).slice(0, 10)
        if (aptDate === validated.date) {
          const aptTime  = (apt.due_at as string).slice(11, 16)
          const aptStart = timeToMinutes(aptTime)
          const aptEnd   = aptStart + ((apt.estimated_max as number) ?? 60)
          freeBlocks = subtractBlock(freeBlocks, aptStart, aptEnd)
        }
      }
    }

    // 3. Sort tasks by priority
    const today       = validated.date
    const in3Days     = offsetDate(today, 3)
    const in7Days     = offsetDate(today, 7)

    const schedulableTasks = allTasks.filter(t =>
      t.status !== 'done' &&
      t.status !== 'cancelled' &&
      t.type !== 'appointment' &&
      t.estimated_max
    )

    schedulableTasks.sort((a, b) => {
      const pa = getPriority(a, today, in3Days, in7Days)
      const pb = getPriority(b, today, in3Days, in7Days)
      if (pa !== pb) return pa - pb
      return ((a.estimated_max as number) ?? 0) - ((b.estimated_max as number) ?? 0)
    })

    // 4. Apply energy modifier
    // High energy: prefer morning for study/work; Low energy: push to afternoon
    const cognitiveTypes = ['study', 'work']
    if (energyLevel === 'high') {
      // Sort cognitive tasks to be first in morning blocks — already handled by priority,
      // but we reorder within same-priority groups
      schedulableTasks.sort((a, b) => {
        const pa = getPriority(a, today, in3Days, in7Days)
        const pb = getPriority(b, today, in3Days, in7Days)
        if (pa !== pb) return pa - pb
        const aCog = cognitiveTypes.includes(a.type as string) ? 0 : 1
        const bCog = cognitiveTypes.includes(b.type as string) ? 0 : 1
        return aCog - bCog
      })
    } else if (energyLevel === 'low') {
      schedulableTasks.sort((a, b) => {
        const pa = getPriority(a, today, in3Days, in7Days)
        const pb = getPriority(b, today, in3Days, in7Days)
        if (pa !== pb) return pa - pb
        const aCog = cognitiveTypes.includes(a.type as string) ? 1 : 0
        const bCog = cognitiveTypes.includes(b.type as string) ? 1 : 0
        return aCog - bCog
      })
    }

    // 5. Assign slots
    const newSlots: Omit<ScheduleSlot, 'id' | 'createdAt'>[] = []
    const displacedTasks: Task[] = []
    const warnings: string[] = []

    for (const task of schedulableTasks) {
      const duration = (task.estimated_max as number)
      const taskId   = task.id as string

      // Find first free block that fits
      let scheduled = false
      for (let bi = 0; bi < freeBlocks.length; bi++) {
        const block = freeBlocks[bi]
        if (block.end - block.start >= duration) {
          const slotStart = block.start
          const slotEnd   = block.start + duration

          newSlots.push({
            userId:    validated.userId,
            taskId,
            date:      validated.date,
            startTime: minutesToTime(slotStart),
            endTime:   minutesToTime(slotEnd),
            isBreak:   false,
          })

          freeBlocks = subtractBlock(freeBlocks, slotStart, slotEnd)
          scheduled  = true
          break
        }

        // Try to split across remaining free time
        if (!scheduled && bi === freeBlocks.length - 1) {
          const availableTime = freeBlocks.reduce((s, b) => s + (b.end - b.start), 0)
          if (availableTime > 0) {
            // Schedule what we can in the first block
            const partial = freeBlocks[0]
            newSlots.push({
              userId:    validated.userId,
              taskId,
              date:      validated.date,
              startTime: minutesToTime(partial.start),
              endTime:   minutesToTime(partial.end),
              isBreak:   false,
            })
            freeBlocks = subtractBlock(freeBlocks, partial.start, partial.end)
            warnings.push(`Task "${task.title}" could not be fully scheduled today (partial slot assigned).`)
            scheduled = true
          }
        }
      }

      if (!scheduled) {
        displacedTasks.push(dbRowToTask(task, validated.userId))
        warnings.push(`Task "${task.title}" could not be scheduled today — no available time.`)
      }
    }

    // 6. Write slots to DB (delete existing for this user+date first)
    await supabase
      .from('schedule_slots')
      .delete()
      .eq('user_id', validated.userId)
      .eq('date', validated.date)

    let savedSlots: ScheduleSlot[] = []
    if (newSlots.length > 0) {
      const { data: inserted } = await supabase
        .from('schedule_slots')
        .insert(newSlots.map(s => ({
          user_id:    s.userId,
          task_id:    s.taskId,
          date:       s.date,
          start_time: s.startTime,
          end_time:   s.endTime,
          is_break:   s.isBreak,
        })))
        .select('*')

      savedSlots = (inserted ?? []).map(dbSlotToSlot)
    }

    // Update tasks status to 'scheduled'
    if (savedSlots.length > 0) {
      const taskIds = Array.from(new Set(savedSlots.map(s => s.taskId)))
      await supabase.from('tasks').update({ status: 'scheduled', updated_at: new Date().toISOString() }).in('id', taskIds)
    }

    await supabase.from('agent_logs').insert({
      user_id:        validated.userId,
      agent:          'scheduler',
      input_summary:  `date=${validated.date} reason=${validated.triggerReason}`,
      output_summary: `${savedSlots.length} slots created, ${displacedTasks.length} displaced`,
      latency_ms:     Date.now() - start,
    })

    return { slots: savedSlots, displacedTasks, warnings }

  } catch (err) {
    await supabase.from('agent_logs').insert({
      user_id:    validated.userId,
      agent:      'scheduler',
      error:      String(err),
      latency_ms: Date.now() - start,
    }).catch(() => {})

    throw err
  }
}

function subtractBlock(blocks: FreeBlock[], subStart: number, subEnd: number): FreeBlock[] {
  const result: FreeBlock[] = []
  for (const b of blocks) {
    if (subEnd <= b.start || subStart >= b.end) {
      result.push(b)
    } else {
      if (subStart > b.start) result.push({ start: b.start, end: subStart })
      if (subEnd < b.end)     result.push({ start: subEnd,  end: b.end   })
    }
  }
  return result
}

function offsetDate(dateStr: string, days: number): string {
  const d = parse(dateStr, 'yyyy-MM-dd', new Date())
  d.setDate(d.getDate() + days)
  return format(d, 'yyyy-MM-dd')
}

function dbRowToTask(row: Record<string, unknown>, userId: string): Task {
  return {
    id:                   row.id as string,
    userId,
    title:                row.title as string,
    description:          row.description as string | undefined,
    category:             row.category as Task['category'],
    type:                 row.type as Task['type'],
    status:               row.status as Task['status'],
    estimatedMin:         row.estimated_min as number | undefined,
    estimatedMax:         row.estimated_max as number | undefined,
    confidence:           row.confidence as number | undefined,
    estimationReasoning:  row.estimation_reasoning as string | undefined,
    actualMinutes:        row.actual_minutes as number | undefined,
    dueAt:                row.due_at as string | undefined,
    isRecurring:          (row.is_recurring as boolean) ?? false,
    recurrenceRule:       row.recurrence_rule as string | undefined,
    parentId:             row.parent_id as string | undefined,
    source:               row.source as Task['source'],
    docUrl:               row.doc_url as string | undefined,
    externalUid:          row.external_uid as string | undefined,
    createdAt:            row.created_at as string,
    updatedAt:            row.updated_at as string,
  }
}

function dbSlotToSlot(row: Record<string, unknown>): ScheduleSlot {
  return {
    id:            row.id as string,
    userId:        row.user_id as string,
    taskId:        row.task_id as string,
    date:          row.date as string,
    startTime:     row.start_time as string,
    endTime:       row.end_time as string,
    pomodoroIndex: row.pomodoro_index as number | undefined,
    isBreak:       (row.is_break as boolean) ?? false,
    createdAt:     row.created_at as string,
  }
}
