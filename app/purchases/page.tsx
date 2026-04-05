// app/purchases/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { TabBar } from '@/components/layout/TabBar'
import { formatRupees } from '@/lib/supabase/types'

const LICENSE_BADGE: Record<string, string> = {
  personal: 'badge-blue', commercial: 'badge-amber', paid_ads: 'badge-red'
}

const NICHE_EMOJI: Record<string, string> = {
  skincare:'🧴', kitchen:'🍳', fitness:'💪', fashion:'👗',
  tech:'📱', food:'🥗', travel:'✈️', home:'🏠',
}

export default async function PurchasesPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: purchases } = await supabase
    .from('purchases')
    .select('*, videos(id, title, niche), profiles:creator_id(display_name)')
    .eq('buyer_id', user.id)
    .eq('payment_status', 'paid')
    .order('created_at', { ascending: false })

  return (
    <div className="app-shell flex flex-col">
      <div className="px-4 pt-8 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight">My Purchases</h1>
      </div>

      <div className="scroller pb-safe">
        {(!purchases || purchases.length === 0) ? (
          <div className="flex flex-col items-center justify-center h-64 gap-4 px-8 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,107,74,.1)' }}>
              <span className="material-symbols-outlined text-3xl" style={{ color: 'var(--a1)' }}>shopping_bag</span>
            </div>
            <h3 className="text-lg font-bold">No purchases yet</h3>
            <p className="text-sm text-[var(--t2)]">Browse the feed and buy your first video.</p>
            <Link href="/home" className="btn-primary no-underline" style={{ width: 'auto', padding: '0 28px', height: 44, fontSize: 13 }}>
              Browse feed
            </Link>
          </div>
        ) : (
          <div className="px-4 flex flex-col gap-3 pb-4">
            {purchases.map(p => {
              const vid = (p as any).videos
              const creator = (p as any).profiles
              const niche = vid?.niche ?? 'skincare'
              return (
                <div key={p.id} className="glass-heavy rounded-[20px] p-3 flex items-center gap-3">
                  <div className={`th-${niche} w-16 h-16 rounded-[14px] flex items-center justify-center text-2xl flex-shrink-0`}>
                    {NICHE_EMOJI[niche] ?? '🎬'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold truncate">{vid?.title}</div>
                    <div className="text-xs text-[var(--t2)] mt-0.5">by {creator?.display_name}</div>
                    <div className="text-[11px] text-[var(--t3)] mt-0.5">
                      {new Date(p.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
                    <span className={LICENSE_BADGE[p.license_type]}>
                      {p.license_type.replace('_', ' ')}
                    </span>
                    <a href={`/api/purchases/download/${p.id}`}
                      className="btn-primary no-underline text-[11px] font-bold"
                      style={{ width: 'auto', padding: '0 12px', height: 28 }}>
                      Download
                    </a>
                    <span className="text-[11px] text-[var(--t2)] cursor-pointer">View license</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <TabBar active="purchases" />
    </div>
  )
}
