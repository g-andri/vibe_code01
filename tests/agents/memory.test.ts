/**
 * Integration test for Memory Agent.
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in env.
 * Uses a real test user from the database.
 */

import { run } from '../../src/agents/memory'

const TEST_USER_ID = process.env.TEST_USER_ID ?? '00000000-0000-0000-0000-000000000001'

describe('Memory Agent', () => {
  it('returns default output when user has no feedback history', async () => {
    const output = await run({ userId: TEST_USER_ID, taskType: 'study' })
    expect(output.sampleSize).toBeGreaterThanOrEqual(0)
    expect(output.adjustmentFactor).toBeGreaterThan(0)
    expect(output.recentFeedback).toBeInstanceOf(Array)
  }, 15000)
})
