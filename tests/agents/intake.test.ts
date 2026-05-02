/**
 * Integration test for Intake Agent.
 * Requires: ANTHROPIC_API_KEY, Supabase credentials.
 * Makes a real Anthropic API call.
 */

import { run } from '../../src/agents/intake'

const TEST_USER_ID = process.env.TEST_USER_ID ?? '00000000-0000-0000-0000-000000000001'

describe('Intake Agent', () => {
  it('parses a simple text task', async () => {
    const output = await run({
      raw:    'I need to finish my statistics assignment by Thursday',
      userId: TEST_USER_ID,
      source: 'text',
    })
    expect(output.tasks.length).toBeGreaterThan(0)
    expect(output.needsConfirmation).toBe(true)
    expect(output.tasks[0].title).toBeTruthy()
    expect(['must_do', 'want_do']).toContain(output.tasks[0].category)
  }, 30000)

  it('parses a forwarded message with social context', async () => {
    const output = await run({
      raw:    "Hey, are you coming to the study group on Friday at 7pm? We're meeting at the library.",
      userId: TEST_USER_ID,
      source: 'message',
    })
    expect(output.tasks.length).toBeGreaterThan(0)
    expect(output.tasks[0].type).toBe('appointment')
  }, 30000)
})
