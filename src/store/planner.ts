import { create } from 'zustand'
import type { PlannerStore, Task, ScheduleSlot, EnergyLevel, AgentStatus } from '@/types'

export const usePlannerStore = create<PlannerStore>((set) => ({
  tasks:        [],
  slots:        [],
  energy:       null,
  agentStatus:  [],
  pendingTasks: [],

  setTasks: (tasks) => set({ tasks }),
  setSlots: (slots) => set({ slots }),
  setEnergy: (level) => set({ energy: level }),

  setAgentStatus: (status: AgentStatus) =>
    set((state) => ({
      agentStatus: [
        ...state.agentStatus.filter(s => s.agent !== status.agent),
        status,
      ],
    })),

  addPending: (task) =>
    set((state) => ({ pendingTasks: [...state.pendingTasks, task] })),

  clearPending: () => set({ pendingTasks: [] }),

  confirmPending: (confirmed) =>
    set((state) => ({
      pendingTasks: [],
      tasks:        [...state.tasks, ...confirmed.filter(t => t.id).map(t => t as Task)],
    })),
}))
