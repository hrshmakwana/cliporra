// app/creator/earnings/page.tsx
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { TabBar } from '@/components/layout/TabBar'
import { formatRupees } from '@/lib/supabase/types'

export default async function EarningsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: summary } = await supabase.rpc('get_creator_earnings_summary', { p_creator_id: user.id })

  const { data: payouts } = await supabase
    .from('payouts')
    .select('*')
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  // Monthly earnings (last 6 months)
  const { data: monthlyRaw } = await supabase
    .from('earnings')
    .select('amount_paise, created_at')
    .eq('creator_id', user.id)
    .gte('created_at', new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString())

  // Aggregate by month
  const monthly: Record<string, number> = {}
  for (const e of monthlyRaw ?? []) {
    const m = new Date(e.created_at).toLocaleString('en-IN', { month: 'short' })
    monthly[m] = (monthly[m] ?? 0) + e.amount_paise
  }
  const monthEntries = Object.entries(monthly).slice(-6)
  const maxVal = Math.max(...monthEntries.map(([, v]) => v), 1)

  const s = summary as any ?? {}

  return (
    <div className="app-shell flex flex-col">
      <div className="glass-heavy px-4 py-4 flex items-center gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <h1 className="text-2xl font-bold">Earnings</h1>
      </div>

      <div className="scroller pb-safe">
        <div className="px-4 pt-4 pb-8 flex flex-col gap-5">
          {/* Total hero */}
          <div className="glass-heavy rounded-[20px] p-6 text-center">
            <div className="text-4xl font-black grad-text">{formatRupees(s.total_earned ?? 0)}</div>
            <div className="text-xs text-[var(--t2)] mt-2 uppercase tracking-widest font-semibold">Total earned</div>
          </div>

          {/* Bar chart */}
          <div className="glass-heavy rounded-[20px] p-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--t3)] mb-4">Monthly earnings</p>
            {monthEntries.length === 0 ? (
              <p className="text-sm text-center text-[var(--t3)] py-4">No data yet</p>
            ) : (
              <div className="flex items-end justify-between gap-2 h-20">
                {monthEntries.map(([month, val]) => (
                  <div key={month} className="flex-1 flex flex-col items-center gap-1.5">
                    <div className="w-full rounded-t-sm transition-all"
                      style={{
                        height: `${Math.max(6, (val / maxVal) * 80)}px`,
                        background: val === maxVal
                          ? 'linear-gradient(to top,#FF6B4A,#FF4E8C)'
                          : 'rgba(0,196,140,.3)',
                      }}/>
                    <span className="text-[9px] text-[var(--t3)]">{month}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Balances */}
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-heavy rounded-[18px] p-4">
              <div className="text-[10px] font-bold text-amber-700 uppercase tracking-wider mb-1">Pending</div>
              <div className="text-xl font-bold">{formatRupees(s.pending ?? 0)}</div>
              <div className="text-[11px] text-[var(--t3)] mt-1">Clears in 48 hrs</div>
            </div>
            <div className="glass-heavy rounded-[18px] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--green)' }}>Available</div>
              <div className="text-xl font-bold" style={{ color: 'var(--green)' }}>{formatRupees(s.available ?? 0)}</div>
              <div className="text-[11px] text-[var(--t3)] mt-1">Ready to withdraw</div>
            </div>
          </div>

          {/* Withdraw button */}
          {(s.available ?? 0) > 0 && (
            <button className="btn-primary h-12 gap-2 text-sm">
              Withdraw {formatRupees(s.available)}
              <span className="material-symbols-outlined text-lg">arrow_forward</span>
            </button>
          )}

          {/* Payout history */}
          <div>
            <h3 className="text-base font-bold mb-3">Payout history</h3>
            {(!payouts || payouts.length === 0) ? (
              <div className="glass-heavy rounded-[18px] p-6 text-center">
                <p className="text-sm text-[var(--t2)]">No payouts yet.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {payouts.map(p => (
                  <div key={p.id} className="glass-heavy rounded-[18px] p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold">
                        {new Date(p.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </div>
                      <div className="text-xs text-[var(--t2)]">Bank ···{p.bank_account_last4 ?? '0000'}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold">{formatRupees(p.amount_paise)}</div>
                      <span className={`badge-${p.status === 'paid' ? 'green' : p.status === 'failed' ? 'red' : 'amber'}`}>
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button className="w-full text-center text-xs text-[var(--t2)] mt-4 py-2">
              Manage bank account
            </button>
          </div>
        </div>
      </div>

      <TabBar active="creator-earnings" mode="creator" />
    </div>
  )
}
