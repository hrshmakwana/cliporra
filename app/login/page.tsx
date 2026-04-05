'use client'
// app/login/page.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) { toast.error(error.message); setLoading(false); return }
    router.push('/home')
  }

  async function handleGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${location.origin}/auth/callback` }
    })
  }

  return (
    <div className="app-shell flex flex-col justify-between px-6 py-10 overflow-y-auto">
      <div className="flex-1 flex flex-col justify-center gap-6">
        <div className="text-center mb-2">
          <div className="text-4xl font-black grad-text tracking-tight">Cliporra</div>
        </div>

        <h2 className="text-[28px] font-bold">Welcome back</h2>

        {/* Social */}
        <div className="flex flex-col gap-3">
          <button onClick={handleGoogle} className="btn-glass gap-3 text-sm font-semibold">
            <span className="font-bold text-base">G</span>Continue with Google
          </button>
          <button className="btn-glass gap-3 text-sm font-semibold">
            🍎 Continue with Apple
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-black/8"/>
          <span className="text-xs text-[var(--t3)] font-medium">or</span>
          <div className="flex-1 h-px bg-black/8"/>
        </div>

        {/* Email form */}
        <form onSubmit={handleLogin} className="flex flex-col gap-3">
          <input className="input-glass" type="email" placeholder="Email"
            value={email} onChange={e => setEmail(e.target.value)} required />
          <input className="input-glass" type="password" placeholder="Password"
            value={password} onChange={e => setPassword(e.target.value)} required />
          <div className="flex justify-end">
            <span className="text-xs font-semibold text-[var(--a1)] cursor-pointer">Forgot password?</span>
          </div>
          <button type="submit" disabled={loading} className="btn-primary h-14 text-base mt-2">
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="text-center text-xs text-[var(--t2)]">
          No account?{' '}
          <Link href="/signup" className="text-[var(--a1)] font-bold">Sign up</Link>
        </p>
      </div>

      {/* Biometric */}
      <div className="flex flex-col items-center gap-2 pb-4">
        <div className="glass w-12 h-12 rounded-full flex items-center justify-center cursor-pointer">
          <span className="material-symbols-outlined text-[var(--t2)]">fingerprint</span>
        </div>
        <span className="text-[11px] text-[var(--t3)]">Use biometrics</span>
      </div>
    </div>
  )
}
