'use client'
// app/profile/ProfileClient.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { TabBar } from '@/components/layout/TabBar'
import type { Profile } from '@/lib/supabase/types'

interface Props { profile: Profile | null; userEmail: string }

const SECTIONS = [
  { label: 'Account', items: [
    { icon: 'person', label: 'Edit profile', action: 'edit' },
    { icon: 'lock', label: 'Change password', action: 'password' },
    { icon: 'link', label: 'Linked accounts', action: 'linked' },
  ]},
  { label: 'Preferences', items: [
    { icon: 'notifications', label: 'Notifications', action: 'notifs' },
    { icon: 'language', label: 'Language', value: 'English', action: 'lang' },
    { icon: 'payments', label: 'Currency', value: 'Auto (₹)', action: 'currency' },
  ]},
  { label: 'Legal', items: [
    { icon: 'gavel', label: 'Terms of service', action: 'terms' },
    { icon: 'policy', label: 'Privacy policy', action: 'privacy' },
    { icon: 'help_center', label: 'License FAQ', action: 'faq' },
  ]},
]

export default function ProfileClient({ profile, userEmail }: Props) {
  const supabase = createClient()
  const router = useRouter()
  const isCreator = profile?.role === 'creator'

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/splash')
  }

  async function handleSwitchToCreator() {
    const { error } = await supabase.from('profiles').update({ role: 'creator' }).eq('id', profile!.id)
    if (!error) { toast.success('Switched to creator mode!'); router.refresh() }
  }

  return (
    <div className="app-shell flex flex-col">
      <div className="glass-heavy px-4 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <button onClick={() => router.back()}>
          <span className="material-symbols-outlined text-2xl" style={{ color: 'var(--a1)' }}>arrow_back</span>
        </button>
        <span className="text-xl font-bold">Profile</span>
        <span className="material-symbols-outlined text-2xl cursor-pointer" style={{ color: 'var(--a1)' }}>settings</span>
      </div>

      <div className="scroller pb-safe">
        <div className="px-4 pt-6 pb-8 flex flex-col gap-6">
          {/* Hero */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <div className="grad w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-bold"
                style={{ boxShadow: '0 8px 20px rgba(255,78,140,.3)' }}>
                {profile?.display_name?.[0]?.toUpperCase() ?? '?'}
              </div>
              {profile?.is_verified && (
                <div className="absolute bottom-0 right-0 bg-white rounded-full w-6 h-6 flex items-center justify-center"
                  style={{ boxShadow: '0 2px 8px rgba(0,0,0,.1)' }}>
                  <span className="material-symbols-outlined text-sm" style={{ color: 'var(--a1)', fontVariationSettings: "'FILL' 1" }}>verified</span>
                </div>
              )}
            </div>
            <div className="text-center">
              <h2 className="text-xl font-bold">{profile?.display_name ?? 'User'}</h2>
              <p className="text-xs text-[var(--t2)] mt-1">{userEmail}</p>
            </div>
            <div className="grad rounded-full px-4 py-1">
              <span className="text-[11px] font-bold text-white uppercase tracking-widest">
                {profile?.role === 'creator' ? 'Creator' : 'Buyer'}
              </span>
            </div>

            {/* Switch mode */}
            {!isCreator && (
              <button onClick={handleSwitchToCreator}
                className="btn-glass text-xs h-9 gap-1.5 mt-1"
                style={{ width: 'auto', padding: '0 16px', border: '1px solid rgba(255,107,74,.3)' }}>
                <span className="material-symbols-outlined text-base" style={{ color: 'var(--a1)' }}>videocam</span>
                Switch to Creator
              </button>
            )}
            {isCreator && (
              <Link href="/creator" className="btn-glass text-xs h-9 gap-1.5 mt-1 no-underline"
                style={{ width: 'auto', padding: '0 16px' }}>
                <span className="material-symbols-outlined text-base" style={{ color: 'var(--a1)' }}>dashboard</span>
                Creator dashboard
              </Link>
            )}
          </div>

          {/* Settings sections */}
          {SECTIONS.map(section => (
            <div key={section.label}>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--t3)] px-1 mb-2">{section.label}</p>
              <div className="glass-heavy rounded-[20px] overflow-hidden">
                {section.items.map((item, i) => (
                  <div key={item.action}>
                    {i > 0 && <div style={{ height: 1, background: 'rgba(0,0,0,.05)', margin: '0 16px' }}/>}
                    <div className="flex items-center justify-between px-5 py-4 cursor-pointer active:bg-white/10 transition-all">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-xl text-[var(--t2)]">{item.icon}</span>
                        <span className="text-sm font-medium">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {(item as any).value && <span className="text-xs text-[var(--t2)]">{(item as any).value}</span>}
                        <span className="material-symbols-outlined text-xl text-[var(--t3)]">chevron_right</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Danger zone */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest px-1 mb-2" style={{ color: '#991B1B' }}>Danger Zone</p>
            <div className="glass-heavy rounded-[20px] overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 cursor-pointer">
                <span className="material-symbols-outlined text-xl" style={{ color: '#DC2626' }}>delete_forever</span>
                <span className="text-sm font-medium" style={{ color: '#DC2626' }}>Delete account</span>
              </div>
            </div>
          </div>

          {/* Logout */}
          <button onClick={handleLogout}
            className="btn-glass h-12 gap-2 text-sm"
            style={{ color: '#DC2626', border: '1px solid rgba(220,38,38,.2)' }}>
            <span className="material-symbols-outlined" style={{ color: '#DC2626' }}>logout</span>
            Log out
          </button>
        </div>
      </div>

      <TabBar active="profile" mode={isCreator ? 'creator' : 'buyer'} />
    </div>
  )
}
