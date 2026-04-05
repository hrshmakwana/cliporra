// app/creator/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { TabBar } from '@/components/layout/TabBar'
import { formatRupees } from '@/lib/supabase/types'

export default async function CreatorDashboard() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  if (profile?.role === 'buyer') redirect('/home')

  // Earnings summary
  const { data: summary } = await supabase.rpc('get_creator_earnings_summary', { p_creator_id: user.id })

  // Video stats
  const { data: videoStats } = await supabase
    .from('videos')
    .select('id, status')
    .eq('creator_id', user.id)

  const liveCount = videoStats?.filter(v => v.status === 'live').length ?? 0

  // Recent sales
  const { data: recentSales } = await supabase
    .from('purchases')
    .select('*, videos(title, niche)')
    .eq('creator_id', user.id)
    .eq('payment_status', 'paid')
    .order('created_at', { ascending: false })
    .limit(5)

  const totalSales = videoStats ? videoStats.length : 0
  const earningsSummary = summary as any ?? {}

  return (
    <div className="app-shell flex flex-col">
      {/* Header */}
      <div className="px-4 pt-8 pb-4 flex justify-between items-start">
        <div>
          <h1 className="text-xl font-bold">Hey {profile?.display_name?.split(' ')[0]} 👋</h1>
          <p className="text-sm text-[var(--t2)] mt-1">Here's how your content is performing.</p>
        </div>
        <div className="grad w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-lg">
          {profile?.display_name?.[0] ?? '?'}
        </div>
      </div>

      <div className="scroller pb-safe">
        <div className="px-4 flex flex-col gap-4 pb-8">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Earned', value: formatRupees(earningsSummary.total_earned ?? 0), color: 'var(--a1)' },
              { label: 'Videos', value: liveCount },
              { label: 'Sales', value: profile?.total_sales ?? 0 },
            ].map(({ label, value, color }) => (
              <div key={label} className="glass-heavy rounded-[18px] p-3.5 text-center">
                <div className="text-base font-bold" style={color ? { color } : {}}>{value}</div>
                <div className="text-[10px] text-[var(--t2)] mt-1 uppercase tracking-wide font-semibold">{label}</div>
              </div>
            ))}
          </div>

          {/* Withdraw card */}
          <div className="glass-heavy rounded-[20px] p-4">
            <div className="flex justify-between items-center mb-3">
              <div>
                <p className="text-xs text-[var(--t2)]">Available to withdraw</p>
                <p className="text-3xl font-extrabold mt-1" style={{ color: 'var(--green)' }}>
                  {formatRupees(earningsSummary.available ?? 0)}
                </p>
              </div>
              <button className="btn-primary" style={{ width: 'auto', padding: '0 18px', height: 38, fontSize: 13 }}>
                Withdraw now
              </button>
            </div>
            {(earningsSummary.pending ?? 0) > 0 && (
              <div className="flex items-center gap-1.5 pt-3 border-t border-black/5">
                <span className="material-symbols-outlined text-[var(--t3)] text-base">schedule</span>
                <span className="text-xs text-[var(--t3)]">
                  {formatRupees(earningsSummary.pending)} clearing in 48 hrs
                </span>
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3">
            <Link href="/creator/upload" className="glass-heavy rounded-[18px] p-4 flex items-center gap-3 no-underline">
              <div className="grad w-9 h-9 rounded-full flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-lg">add</span>
              </div>
              <span className="text-sm font-semibold">Upload video</span>
            </Link>
            <Link href="/creator/earnings" className="glass-heavy rounded-[18px] p-4 flex items-center gap-3 no-underline">
              <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: 'rgba(0,196,140,.15)' }}>
                <span className="material-symbols-outlined text-[var(--green)] text-lg">payments</span>
              </div>
              <span className="text-sm font-semibold">Earnings</span>
            </Link>
          </div>

          {/* Recent sales */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-base font-bold">Recent sales</h2>
              <Link href="/creator/videos" className="text-xs font-semibold no-underline" style={{ color: 'var(--a1)' }}>See all</Link>
            </div>
            {(!recentSales || recentSales.length === 0) ? (
              <div className="glass-heavy rounded-[18px] p-8 text-center">
                <div className="text-3xl mb-2">💸</div>
                <p className="text-sm text-[var(--t2)]">No sales yet. Upload your first video!</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {recentSales.map(sale => {
                  const vid = (sale as any).videos
                  return (
                    <div key={sale.id} className="glass-heavy rounded-[18px] p-3 flex items-center gap-3">
                      <div className={`th-${vid?.niche ?? 'skin'} w-12 h-12 rounded-[12px] flex items-center justify-center text-xl flex-shrink-0`}>
                        {vid?.niche === 'skincare' ? '🧴' : vid?.niche === 'kitchen' ? '🍳' : '🎬'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold truncate">{vid?.title}</div>
                        <span className={`badge-${sale.license_type === 'paid_ads' ? 'red' : sale.license_type === 'commercial' ? 'amber' : 'blue'} text-[9px]`}>
                          {sale.license_type.replace('_', ' ').toUpperCase()}
                        </span>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-sm font-bold" style={{ color: 'var(--green)' }}>
                          +{formatRupees(sale.creator_payout_paise)}
                        </div>
                        <div className="text-[11px] text-[var(--t3)]">
                          {new Date(sale.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <TabBar active="creator-home" mode="creator" />
    </div>
  )
}
