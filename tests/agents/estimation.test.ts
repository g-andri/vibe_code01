/**
 * Integration test for Estimation Agent.
 * Requires: ANTHROPIC_API_KEY, Supabase credentials.
 * Makes a real Anthropic API call.
 */

import { run } from '../../src/agents/estimation'

const TEST_USER_ID = process.env.TEST_USER_ID ?? '00000000-0000-0000-0000-000000000001'

describe('Estimation Agent', () => {
  it('returns a valid estimation for a study task', async () => {
    const output = await run({
      task:   { title: 'Write a 1500-word essay on climate change', type: 'study' },
      userId: TEST_USER_ID,
    })
    expect(output.estimatedMin).toBeGreaterThan(0)
    expect(output.estimatedMax).toBeGreaterThanOrEqual(output.estimatedMin)
    expect(output.confidence).toBeGreaterThanOrEqual(0)
    expect(output.confidence).toBeLessThanOrEqual(1)
    expect(output.reasoning).toBeTruthy()
    expect(output.breakdown).toBeInstanceOf(Array)
  }, 30000)
})
