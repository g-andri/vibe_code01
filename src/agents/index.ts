// Agent orchestrator — runs the full intake → estimation pipeline
import type { IntakeInput, IntakeOutput, EstimationOutput } from '@/types'
import * as intakeAgent from './intake'
import * as estimationAgent from './estimation'

export interface PipelineOutput {
  intake:      IntakeOutput
  estimations: EstimationOutput[]
}

export async function runIntakePipeline(input: IntakeInput): Promise<PipelineOutput> {
  const intakeOutput = await intakeAgent.run(input)

  const estimations = await Promise.all(
    intakeOutput.tasks.map(task =>
      estimationAgent.run({
        task,
        userId:  input.userId,
        docText: input.docText,
      })
    )
  )

  // Merge estimation results into tasks
  intakeOutput.tasks = intakeOutput.tasks.map((task, i) => ({
    ...task,
    estimatedMin:        estimations[i].estimatedMin,
    estimatedMax:        estimations[i].estimatedMax,
    confidence:          estimations[i].confidence,
    estimationReasoning: estimations[i].reasoning,
  }))

  return { intake: intakeOutput, estimations }
}

export { run as runMemory }      from './memory'
export { run as runEstimation }  from './estimation'
export { run as runIntake }      from './intake'
export { run as runScheduler }   from './scheduler'
export { run as runMonitor }     from './monitor'
