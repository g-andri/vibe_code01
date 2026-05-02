// ── Enums (mirror DB enums) ──────────────────────────────────────────────
export type TaskCategory = 'must_do' | 'want_do'
export type TaskType     = 'study' | 'work' | 'leisure' | 'appointment' | 'other'
export type TaskStatus   = 'pending' | 'scheduled' | 'in_progress' | 'done' | 'deferred' | 'cancelled'
export type TaskSource   = 'text' | 'ical' | 'document' | 'message' | 'manual'
export type EnergyLevel  = 'low' | 'medium' | 'high'
export type AgentName    = 'intake' | 'estimation' | 'scheduler' | 'monitor' | 'memory'
export type DayOfWeek    = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

// ── Core entities ─────────────────────────────────────────────────────────
export interface Task {
  id:                    string
  userId:                string
  title:                 string
  description?:          string
  category:              TaskCategory
  type:                  TaskType
  status:                TaskStatus
  estimatedMin?:         number
  estimatedMax?:         number
  confidence?:           number
  estimationReasoning?:  string
  actualMinutes?:        number
  dueAt?:                string      // ISO string
  isRecurring:           boolean
  recurrenceRule?:       string
  parentId?:             string
  source:                TaskSource
  docUrl?:               string
  externalUid?:          string
  createdAt:             string
  updatedAt:             string
  // UI-only (not persisted)
  subtasks?:             Task[]
}

export interface ScheduleSlot {
  id:             string
  userId:         string
  taskId:         string
  task?:          Task
  date:           string           // YYYY-MM-DD
  startTime:      string           // HH:mm
  endTime:        string           // HH:mm
  pomodoroIndex?: number
  isBreak:        boolean
  createdAt:      string
}

export interface ReservedSlot {
  id:          string
  userId:      string
  label:       string
  dayOfWeek:   DayOfWeek
  startTime:   string
  endTime:     string
  isActive:    boolean
}

export interface EnergyLog {
  id:      string
  userId:  string
  date:    string
  level:   EnergyLevel
  setAt:   string
}

export interface Feedback {
  id:             string
  userId:         string
  taskId:         string
  actualMinutes:  number
  difficulty?:    number  // 1–5
  notes?:         string
  createdAt:      string
}

export interface DailySummary {
  id:                 string
  userId:             string
  date:               string
  summaryText:        string
  productivityScore:  number
  tasksPlanned:       number
  tasksDone:          number
}

// ── Weekly template (stored as JSONB) ─────────────────────────────────────
export interface DayTemplate {
  start:     string      // HH:mm
  end:       string      // HH:mm
  available: boolean
}
export type WeeklyTemplate = Record<DayOfWeek, DayTemplate>

// ── Agent I/O contracts ───────────────────────────────────────────────────

export interface IntakeInput {
  raw:      string
  userId:   string
  source:   TaskSource
  docText?: string
}
export interface IntakeOutput {
  tasks:                  Partial<Task>[]
  needsConfirmation:      boolean
  clarificationQuestion?: string
  confidence:             number
}

export interface EstimationInput {
  task:     Partial<Task>
  userId:   string
  docText?: string
}
export interface EstimationOutput {
  estimatedMin:  number
  estimatedMax:  number
  confidence:    number
  breakdown:     Array<{ title: string; minutes: number }>
  reasoning:     string
}

export interface SchedulerInput {
  userId:        string
  date:          string        // YYYY-MM-DD
  triggerReason: string
}
export interface SchedulerOutput {
  slots:          ScheduleSlot[]
  displacedTasks: Task[]
  warnings:       string[]
}

export interface MonitorInput {
  userId:  string
  slotId:  string
  elapsed: number        // minutes since slot start
}
export interface MonitorOutput {
  status:      'on_track' | 'overrun' | 'done'
  suggestion?: string
  reschedule?: boolean
}

export interface MemoryInput {
  userId:   string
  taskType: TaskType
}
export interface MemoryOutput {
  averageMinutes:   number | null
  sampleSize:       number
  adjustmentFactor: number
  recentFeedback:   Feedback[]
}

// ── Agent status (for live UI indicator) ──────────────────────────────────
export interface AgentStatus {
  agent:     AgentName
  state:     'idle' | 'thinking' | 'done' | 'error'
  message?:  string
  updatedAt: string
}

// ── Zustand store shape ───────────────────────────────────────────────────
export interface PlannerStore {
  tasks:        Task[]
  slots:        ScheduleSlot[]
  energy:       EnergyLevel | null
  agentStatus:  AgentStatus[]
  pendingTasks: Partial<Task>[]

  setTasks:       (tasks: Task[]) => void
  setSlots:       (slots: ScheduleSlot[]) => void
  setEnergy:      (level: EnergyLevel) => void
  setAgentStatus: (status: AgentStatus) => void
  addPending:     (task: Partial<Task>) => void
  clearPending:   () => void
  confirmPending: (confirmed: Partial<Task>[]) => void
}

// ── User profile ──────────────────────────────────────────────────────────
export interface UserProfile {
  id:             string
  displayName?:   string
  timezone:       string
  weeklyTemplate: WeeklyTemplate
  createdAt:      string
  updatedAt:      string
}
