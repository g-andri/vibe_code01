import { Redis } from '@upstash/redis'

let redis: Redis | null = null

export function getRedis(): Redis {
  if (!redis) {
    const url = process.env.UPSTASH_REDIS_REST_URL
    const token = process.env.UPSTASH_REDIS_REST_TOKEN
    if (!url || !token) throw new Error('Upstash Redis credentials not set')
    redis = new Redis({ url, token })
  }
  return redis
}

// Publish agent status event to Redis for SSE streaming
export async function publishAgentStatus(
  userId: string,
  event: {
    agent: string
    state: string
    message?: string
    updatedAt: string
  }
): Promise<void> {
  try {
    const r = getRedis()
    await r.publish(`agent-status:${userId}`, JSON.stringify(event))
  } catch {
    // Non-fatal: status updates are best-effort
  }
}
