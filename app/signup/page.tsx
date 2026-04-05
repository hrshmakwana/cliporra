'use client'
// app/signup/page.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'

export default function SignupPage() {
  const router = useRouter()
  const supabase = createClient()
  const [role, setRole] = useState<'buyer' | 'creator'>('buyer')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) { toast.error('Passwords do not match'); return }
    if (!agreed) { toast.error('Please agree to the Terms'); return }
    setLoading(true)
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { role } }
    })
    if (error) { toast.error(error.message); setLoading(false); return }
    toast.success('Account created!')
    router.push(role === 'creator' ? '/onboarding/creator' : '/onboarding/buyer')
  }

  const roleBtn = (r: 'buyer' | 'creator', emoji: string, label: string, sub: string) => (
    <div onClick={() => setRole(r)} className="glass rounded-[20px] p-5 flex flex-col gap-3 cursor-pointer transition-all"
      style={role === r ? { border: '2px solid var(--a1)', background: 'rgba(255,107,74,.06)' } : {}}>
      <span className="text-2xl">{emoji}</span>
      <div>
        <div className="text-sm font-bold">{label}</div>
        {role === r && <div className="text-xs font-semibold mt-1" style={{ color: 'var(--a1)' }}>Selected</div>}
      </div>
    </div>
  )

  return (
    <div className="app-shell flex flex-col px-6 py-8 overflow-y-auto">
      <button onClick={() => router.back()} className="mb-4 text-left">
        <span className="material-symbols-outlined" style={{ color: 'var(--a1)' }}>arrow_back</span>
      </button>
      <h1 className="text-[32px] font-extrabold tracking-tight mb-6">Create account</h1>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {roleBtn('buyer', '🛍️', 'I want to buy', '')}
        {roleBtn('creator', '🎬', 'I want to sell', '')}
      </div>

      <p className="text-center text-[11px] text-[var(--t3)] font-semibold uppercase tracking-widest mb-4">Or continue with</p>
      <div className="flex flex-col gap-3 mb-5">
        <button className="btn-glass text-sm font-semibold gap-3"><span className="font-bold">G</span>Continue with Google</button>
        <button className="btn-glass text-sm font-semibold gap-3">🍎 Continue with Apple</button>
      </div>

      <div className="flex items-center gap-4 mb-5">
        <div className="flex-1 h-px bg-black/8"/>
        <span className="text-xs text-[var(--t3)]">or</span>
        <div className="flex-1 h-px bg-black/8"/>
      </div>

      <form onSubmit={handleSignup} className="flex flex-col gap-3">
        <input className="input-glass" type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
        <input className="input-glass" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required />
        <input className="input-glass" type="password" placeholder="Confirm password" value={confirm} onChange={e => setConfirm(e.target.value)} required />
        <label className="flex items-start gap-3 px-1 py-2 cursor-pointer">
          <input type="checkbox" className="mt-1 accent-[var(--a1)] flex-shrink-0" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
          <span className="text-xs text-[var(--t2)] leading-relaxed">
            I agree to <span className="text-[var(--a1)] font-semibold">Terms of Service</span> and{' '}
            <span className="text-[var(--a1)] font-semibold">Privacy Policy</span>
          </span>
        </label>
        <button type="submit" disabled={loading} className="btn-primary h-14 text-base mt-2">
          {loading ? 'Creating…' : 'Create account'}
        </button>
      </form>

      <p className="text-center text-xs text-[var(--t2)] mt-6">
        Already have an account?{' '}
        <Link href="/login" className="text-[var(--a1)] font-bold">Log in</Link>
      </p>
    </div>
  )
}
