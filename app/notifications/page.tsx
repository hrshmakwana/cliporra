'use client'
// app/notifications/page.tsx
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { TabBar } from '@/components/layout/TabBar'
import type { Notification } from '@/lib/supabase/types'

const NOTIF_ICONS: Record<string, { icon: string; bg: string; color: string }> = {
  sale:     { icon: 'payments',        bg: '#DCFCE7', color: '#166534' },
  approved: { icon: 'check_circle',    bg: '#DCFCE7', color: '#166534' },
  rejected: { icon: 'cancel',          bg: '#FEE2E2', color: '#991B1B' },
  payout:   { icon: 'account_balance', bg: '#CCFBF1', color: '#0F766E' },
  follow:   { icon: 'person_add',      bg: '#F3E8FF', color: '#7C3AED' },
  download: { icon: 'file_download',   bg: '#DBEAFE', color: '#1E40AF' },
  review:   { icon: 'rate_review',     bg: '#FEF3C7', color: '#92400E' },
}

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime()
  const h = Math.floor(diff / 3600000)
  if (h < 1) return `${Math.floor(diff / 60000)}m ago`
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export default function NotificationsPage() {
  const supabase = createClient()
  const router = useRouter()
  const [notifs, setNotifs] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50)

      setNotifs(data ?? [])
      setLoading(false)

      // Mark all as read
      await supabase.from('notifications').update({ is_read: true })
        .eq('user_id', user.id).eq('is_read', false)

      // Subscribe to new notifications
      supabase
        .channel('notifications')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
          payload => setNotifs(prev => [payload.new as Notification, ...prev])
        )
        .subscribe()
    }
    load()
  }, [])

  const today = notifs.filter(n => {
    const d = new Date(n.created_at)
    const now = new Date()
    return d.toDateString() === now.toDateString()
  })
  const yesterday = notifs.filter(n => {
    const d = new Date(n.created_at)
    const y = new Date()
    y.setDate(y.getDate() - 1)
    return d.toDateString() === y.toDateString()
  })
  const earlier = notifs.filter(n => {
    const d = new Date(n.created_at)
    const y = new Date()
    y.setDate(y.getDate() - 1)
    return d < y
  })

  function NotifRow({ n }: { n: Notification }) {
    const cfg = NOTIF_ICONS[n.type] ?? NOTIF_ICONS.download
    return (
      <div className="flex items-start gap-3.5 p-3.5 rounded-[18px] mb-2 transition-all"
        style={{
          background: n.is_read ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.78)',
          backdropFilter: 'blur(16px)',
          border: n.is_read ? '1px solid rgba(255,255,255,.4)' : '1px solid rgba(255,255,255,.6)',
          borderLeft: n.is_read ? undefined : `3px solid var(--a1)`,
        }}>
        <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ background: cfg.bg }}>
          <span className="material-symbols-outlined text-xl" style={{ color: cfg.color, fontVariationSettings: "'FILL' 1" }}>
            {cfg.icon}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm leading-snug" dangerouslySetInnerHTML={{ __html: n.body }}/>
          <div className="text-[11px] text-[var(--t3)] mt-1">{timeAgo(n.created_at)}</div>
        </div>
      </div>
    )
  }

  function Section({ title, items }: { title: string; items: Notification[] }) {
    if (!items.length) return null
    return (
      <div className="mb-2">
        <p className="text-[11px] font-bold uppercase tracking-widest text-[var(--t3)] mb-2.5 px-1">{title}</p>
        {items.map(n => <NotifRow key={n.id} n={n} />)}
      </div>
    )
  }

  return (
    <div className="app-shell flex flex-col">
      <div className="px-4 pt-8 pb-4 flex justify-between items-end">
        <h1 className="text-3xl font-extrabold tracking-tight">Notifications</h1>
        <span className="text-sm font-semibold pb-1 cursor-pointer" style={{ color: 'var(--a1)' }}>Mark all read</span>
      </div>

      <div className="scroller pb-safe px-4 pt-2">
        {loading ? (
          <div className="text-center py-12 text-[var(--t3)]">Loading…</div>
        ) : notifs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-56 gap-3 text-center">
            <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: 'rgba(0,0,0,.05)' }}>
              <span className="material-symbols-outlined text-3xl text-[var(--t3)]">notifications_none</span>
            </div>
            <p className="text-base font-bold">All caught up</p>
            <p className="text-sm text-[var(--t2)]">We'll let you know when something happens.</p>
          </div>
        ) : (
          <>
            <Section title="Today" items={today} />
            <Section title="Yesterday" items={yesterday} />
            <Section title="Earlier" items={earlier} />
          </>
        )}
      </div>

      <TabBar active="home" />
    </div>
  )
}
