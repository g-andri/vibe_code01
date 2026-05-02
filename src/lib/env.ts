import { z } from 'zod'

const envSchema = z.object({
  ANTHROPIC_API_KEY:           z.string().min(1),
  NEXT_PUBLIC_SUPABASE_URL:    z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY:   z.string().min(1).optional(),
  UPSTASH_REDIS_REST_URL:      z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN:    z.string().min(1).optional(),
  NEXT_PUBLIC_APP_URL:         z.string().url().default('http://localhost:3000'),
})

function validateEnv() {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const missing = parsed.error.issues.map(i => i.path.join('.')).join(', ')
    throw new Error(`Missing required environment variables: ${missing}`)
  }
  return parsed.data
}

// Only validate server-side
export const env = typeof window === 'undefined' ? validateEnv() : ({} as ReturnType<typeof validateEnv>)
