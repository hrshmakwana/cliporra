'use client'
// app/splash/page.tsx
import Link from 'next/link'

const cards = [
  { emoji: '🧴', cls: 'th-skin' }, { emoji: '🍳', cls: 'th-kitchen' },
  { emoji: '💪', cls: 'th-fitness' }, { emoji: '👗', cls: 'th-fashion' },
]

export default function SplashPage() {
  return (
    <div className="app-shell flex flex-col justify-between overflow-hidden">
      {/* Ambient blobs */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(at 15% 15%, rgba(255,107,74,.13) 0, transparent 55%), radial-gradient(at 85% 5%, rgba(255,78,140,.11) 0, transparent 50%)'
      }}/>

      <div className="flex-1 flex flex-col items-center justify-center px-8 gap-9 relative z-10">
        {/* Logo */}
        <div className="text-center">
          <h1 className="text-5xl font-black tracking-tight grad-text leading-none">Cliporra</h1>
          <p className="text-base text-[var(--t2)] mt-3 leading-relaxed">
            The marketplace for authentic<br/>video content.
          </p>
        </div>

        {/* Preview grid */}
        <div className="glass w-full rounded-[32px] p-4" style={{ boxShadow: '0 24px 48px rgba(255,107,74,.12)' }}>
          <div className="grid grid-cols-2 gap-3">
            {cards.map((c, i) => (
              <div key={i} className={`${c.cls} h-32 rounded-[20px] flex items-center justify-center text-5xl relative overflow-hidden`}>
                <div className="watermark"><span>Cliporra</span></div>
                <span className="relative z-10 opacity-70">{c.emoji}</span>
              </div>
            ))}
          </div>
        </div>

        {/* CTAs */}
        <div className="w-full flex flex-col gap-3">
          <Link href="/signup" className="btn-primary text-lg h-14 no-underline">
            Get started
          </Link>
          <Link href="/login" className="btn-glass text-base h-12 no-underline">
            Log in
          </Link>
        </div>
      </div>

      <p className="text-center px-6 pb-9 text-[11px] text-[var(--t3)] relative z-10">
        By continuing you agree to our{' '}
        <span className="text-[var(--a1)]">Terms</span> &{' '}
        <span className="text-[var(--a1)]">Privacy</span>
      </p>
    </div>
  )
}
