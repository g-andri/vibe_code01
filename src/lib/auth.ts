import { createSupabaseServerClient } from './supabase-server'
import { NextResponse } from 'next/server'

export async function requireAuth() {
  const supabase = createSupabaseServerClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) {
    return { user: null, error: NextResponse.json({ data: null, error: 'Unauthorized' }, { status: 401 }) }
  }
  return { user, error: null }
}
