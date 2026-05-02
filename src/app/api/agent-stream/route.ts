import { NextRequest } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase-server'

export const runtime = 'edge'

export async function GET(req: NextRequest) {
  const supabase = createSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return new Response('Unauthorized', { status: 401 })
  }

  // SSE stream — we poll agent_logs for recent activity since Upstash REST
  // doesn't support native pub/sub over SSE in edge runtime.
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      // Initial heartbeat
      send({ type: 'connected', updatedAt: new Date().toISOString() })

      // Poll every 3 seconds for recent agent logs
      let lastCheck = new Date(Date.now() - 10000).toISOString()
      const interval = setInterval(async () => {
        try {
          const { data: logs } = await supabase
            .from('agent_logs')
            .select('agent, error, created_at')
            .eq('user_id', user.id)
            .gte('created_at', lastCheck)
            .order('created_at', { ascending: false })
            .limit(5)

          lastCheck = new Date().toISOString()

          if (logs && logs.length > 0) {
            for (const log of logs) {
              send({
                agent:     log.agent,
                state:     log.error ? 'error' : 'done',
                message:   log.error ?? `${log.agent} completed`,
                updatedAt: log.created_at,
              })
            }
          }
        } catch {
          clearInterval(interval)
          controller.close()
        }
      }, 3000)

      // Clean up after 5 minutes
      setTimeout(() => {
        clearInterval(interval)
        controller.close()
      }, 5 * 60 * 1000)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type':      'text/event-stream',
      'Cache-Control':     'no-cache',
      'Connection':        'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
