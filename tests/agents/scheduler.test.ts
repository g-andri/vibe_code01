/**
 * Integration test for Scheduler Agent.
 * Requires: Supabase credentials and a test user with tasks.
 * Does NOT call Anthropic API (scheduler is deterministic).
 */

import { run } from '../../src/agents/scheduler'
import { format } from 'date-fns'

const TEST_USER_ID = process.env.TEST_USER_ID ?? '00000000-0000-0000-0000-000000000001'

describe('Scheduler Agent', () => {
  it('returns slots and warnings for today', async () => {
    const today  = format(new Date(), 'yyyy-MM-dd')
    const output = await run({
      userId:        TEST_USER_ID,
      date:          today,
      triggerReason: 'test',
    })
    expect(output.slots).toBeInstanceOf(Array)
    expect(output.displacedTasks).toBeInstanceOf(Array)
    expect(output.warnings).toBeInstanceOf(Array)
  }, 30000)
})
