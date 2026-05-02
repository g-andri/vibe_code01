'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getSupabaseBrowserClient } from '@/lib/supabase-browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function SignupPage() {
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [name,     setName]     = useState('')
  const [error,    setError]    = useState<string | null>(null)
  const [loading,  setLoading]  = useState(false)
  const [done,     setDone]     = useState(false)
  const router = useRouter()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const supabase = getSupabaseBrowserClient()
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { display_name: name } },
    })
    if (error) { setError(error.message); setLoading(false); return }
    setDone(true)
  }

  if (done) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center space-y-3 animate-slide-up">
          <h1 className="font-serif text-2xl text-ink">Check your email</h1>
          <p className="text-sm text-ink-muted">We&apos;ve sent a confirmation link to <strong>{email}</strong></p>
          <Link href="/login" className="text-accent text-sm underline">Back to login</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6 animate-slide-up">
        <div className="text-center">
          <h1 className="font-serif text-3xl text-ink">Create account</h1>
          <p className="text-sm text-ink-muted mt-1">Start planning smarter</p>
        </div>

        <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
          <form onSubmit={handleSignup} className="space-y-3">
            <div>
              <Label htmlFor="name" className="text-xs text-ink-muted">Name</Label>
              <Input id="name" value={name} onChange={e => setName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label htmlFor="email" className="text-xs text-ink-muted">Email</Label>
              <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1" required />
            </div>
            <div>
              <Label htmlFor="password" className="text-xs text-ink-muted">Password</Label>
              <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1" required minLength={8} />
            </div>
            {error && <p className="text-xs text-accent">{error}</p>}
            <Button type="submit" disabled={loading} className="w-full bg-accent hover:bg-accent/90 text-white">
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-ink-muted">
          Have an account? <Link href="/login" className="text-accent underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
