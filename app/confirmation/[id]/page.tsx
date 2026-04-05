// app/confirmation/[id]/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { formatRupees } from '@/lib/supabase/types'

export default async function ConfirmationPage({ params }: { params: { id: string } }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: purchase } = await supabase
    .from('purchases')
    .select('*, videos(title, niche), profiles:creator_id(display_name)')
    .eq('id', params.id)
    .eq('buyer_id', user.id)
    .single()

  if (!purchase || purchase.payment_status !== 'paid') notFound()

  const downloadUrl = `/api/purchases/download/${purchase.id}`

  return (
    <div className="app-shell flex flex-col items-center justify-center px-8 py-12 overflow-y-auto relative">
      {/* Confetti dots */}
      {[['top-20 left-14', '#FF6B4A'],['top-24 right-20','#2DD4BF'],['top-40 left-10','#FF4E8C'],['top-52 right-12','#FF6B4A']].map(([pos, color], i) => (
        <div key={i} className={`absolute ${pos} rounded-full opacity-35`}
          style={{ width: 10, height: 10, background: color }}/>
      ))}

      <div className="w-full max-w-xs flex flex-col items-center gap-6">
        {/* Success icon */}
        <div className="w-20 h-20 rounded-full flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,#4ADE80,#22C55E)', boxShadow: '0 12px 32px rgba(74,222,128,.40)' }}>
          <span className="material-symbols-outlined text-white text-5xl" style={{ fontVariationSettings: "'FILL' 1" }}>check</span>
        </div>

        <div className="text-center">
          <h1 className="text-3xl font-extrabold tracking-tight mb-2">Purchase complete!</h1>
          <p className="text-sm text-[var(--t2)]">Your video is ready to download.</p>
        </div>

        <div className="glass rounded-full px-4 py-1.5">
          <span className="text-xs font-semibold text-[var(--t2)] tracking-wider uppercase">
            Order #{purchase.id.slice(-8).toUpperCase()}
          </span>
        </div>

        {/* Summary card */}
        <div className="glass-heavy w-full rounded-[20px] p-4">
          <div className="text-sm font-bold mb-1">{(purchase as any).videos?.title}</div>
          <div className="text-xs text-[var(--t2)]">by {(purchase as any).profiles?.display_name}</div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-black/5">
            <span className="text-xs text-[var(--t2)]">License</span>
            <span className="text-xs font-semibold capitalize">{purchase.license_type.replace('_', ' ')}</span>
          </div>
          <div className="flex items-center justify-between mt-1">
            <span className="text-xs text-[var(--t2)]">Amount paid</span>
            <span className="text-sm font-bold" style={{ color: 'var(--a1)' }}>{formatRupees(purchase.amount_paise)}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full flex flex-col gap-3">
          <a href={downloadUrl} className="btn-primary h-14 text-base no-underline gap-2">
            <span className="material-symbols-outlined text-xl">download</span>
            Download video
          </a>
          <button className="btn-glass h-12 text-sm">View license certificate</button>
        </div>

        <p className="text-center text-xs text-[var(--t2)] leading-relaxed max-w-[200px]">
          Your license is valid immediately.<br/>Receipt sent to your email.
        </p>

        <Link href="/home" className="text-sm font-bold no-underline" style={{ color: 'var(--a1)' }}>
          Back to feed
        </Link>
      </div>

      {/* Bottom indicator */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-28 h-1 rounded-full bg-black/10"/>
    </div>
  )
}
