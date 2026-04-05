'use client'
// app/onboarding/buyer/page.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

const NICHES = [
  { slug:'skincare', label:'Skincare', emoji:'🧴' },
  { slug:'kitchen',  label:'Kitchen',  emoji:'🍳' },
  { slug:'fitness',  label:'Fitness',  emoji:'💪' },
  { slug:'fashion',  label:'Fashion',  emoji:'👗' },
  { slug:'tech',     label:'Tech',     emoji:'📱' },
  { slug:'food',     label:'Food',     emoji:'🥗' },
  { slug:'travel',   label:'Travel',   emoji:'✈️' },
  { slug:'home',     label:'Home',     emoji:'🏠' },
  { slug:'supplements', label:'Supplements', emoji:'💊' },
  { slug:'baby',     label:'Baby',     emoji:'🍼' },
  { slug:'pets',     label:'Pets',     emoji:'🐾' },
  { slug:'auto',     label:'Auto',     emoji:'🚗' },
]

export default function BuyerOnboardingPage() {
  const supabase = createClient()
  const router = useRouter()
  const [selected, setSelected] = useState<Set<string>>(new Set(['skincare']))
  const [saving, setSaving] = useState(false)

  function toggle(slug: string) {
    setSelected(prev => {
      const s = new Set(prev)
      s.has(slug) ? s.delete(slug) : s.add(slug)
      return s
    })
  }

  async function handleContinue() {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    await supabase.from('profiles').update({
      niche_prefs: Array.from(selected)
    }).eq('id', user.id)

    toast.success('Preferences saved!')
    router.push('/home')
  }

  return (
    <div className="app-shell flex flex-col">
      {/* Progress bar */}
      <div className="px-6 pt-8 pb-3 flex items-center gap-3">
        <div className="flex-1 flex gap-2">
          <div className="h-1.5 flex-1 rounded-full grad"/>
          <div className="h-1.5 flex-1 rounded-full bg-black/8"/>
        </div>
        <span className="text-[11px] text-[var(--t3)] font-semibold whitespace-nowrap">Step 1 of 2</span>
      </div>

      <div className="px-6 pb-3">
        <h1 className="text-[28px] font-bold leading-tight">What do you need?</h1>
        <p className="text-sm text-[var(--t2)] mt-2">Pick your niches — we'll personalise your feed.</p>
      </div>

      {/* Grid */}
      <div className="scroller px-5 pb-6" style={{ paddingBottom: 100 }}>
        <div className="grid grid-cols-3 gap-3 pt-2">
          {NICHES.map(n => {
            const isSel = selected.has(n.slug)
            return (
              <button
                key={n.slug}
                onClick={() => toggle(n.slug)}
                className="flex flex-col items-center justify-center rounded-[18px] py-4 px-2 gap-1.5 transition-all cursor-pointer"
                style={isSel
                  ? { border: '2px solid var(--a1)', background: 'rgba(255,107,74,.06)', fontFamily: 'inherit' }
                  : { border: '1px solid rgba(255,255,255,.35)', background: 'rgba(255,255,255,.18)', backdropFilter: 'blur(16px)', fontFamily: 'inherit' }
                }>
                <span style={{ fontSize: 30 }}>{n.emoji}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--t1)' }}>{n.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* CTA */}
      <div className="fixed bottom-0 z-50 px-6 pb-10 pt-4 w-full max-w-[430px]"
        style={{ left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(to top, #FDF8F3 70%, transparent)' }}>
        <button onClick={handleContinue} disabled={saving || selected.size === 0} className="btn-primary h-14 text-base mb-3">
          {saving ? 'Saving…' : 'Continue'}
        </button>
        <button onClick={() => router.push('/home')}
          style={{ background: 'none', border: 'none', width: '100%', padding: '8px', color: 'var(--t3)', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
          Skip for now
        </button>
      </div>
    </div>
  )
}
