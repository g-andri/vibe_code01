/**
 * Integration test for Monitor Agent.
 * Requires: ANTHROPIC_API_KEY, Supabase credentials.
 */

import { run } from '../../src/agents/monitor'

const TEST_USER_ID = process.env.TEST_USER_ID ?? '00000000-0000-0000-0000-000000000001'
const TEST_SLOT_ID = process.env.TEST_SLOT_ID  ?? '00000000-0000-0000-0000-000000000002'

describe('Monitor Agent', () => {
  it('returns on_track for non-overrunning slot', async () => {
    const output = await run({
      userId:  TEST_USER_ID,
      slotId:  TEST_SLOT_ID,
      elapsed: 10, // only 10 minutes — well within threshold
    })
    expect(output.status).toBe('on_track')
  }, 30000)
})
