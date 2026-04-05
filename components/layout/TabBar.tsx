'use client'
// components/layout/TabBar.tsx
import Link from 'next/link'
import { usePathname } from 'next/navigation'

type TabId = 'home' | 'search' | 'upload' | 'purchases' | 'profile' |
             'creator-home' | 'creator-videos' | 'creator-earnings'

interface Props { active: TabId; mode?: 'buyer' | 'creator' }

export function TabBar({ active, mode }: Props) {
  const pathname = usePathname()
  const isCreator = mode === 'creator' || pathname.startsWith('/creator')

  const buyerTabs = [
    { id: 'home',      icon: 'home',         href: '/home',      label: 'Home' },
    { id: 'search',    icon: 'search',       href: '/search',    label: 'Search' },
    { id: 'upload',    icon: 'add',          href: '/creator/upload', label: 'Upload', fab: true },
    { id: 'purchases', icon: 'shopping_bag', href: '/purchases', label: 'Purchases' },
    { id: 'profile',   icon: 'person',       href: '/profile',   label: 'Profile' },
  ]

  const creatorTabs = [
    { id: 'creator-home',     icon: 'home',         href: '/creator',          label: 'Home' },
    { id: 'creator-videos',   icon: 'play_circle',  href: '/creator/videos',   label: 'Videos' },
    { id: 'upload',           icon: 'add',          href: '/creator/upload',   label: 'Upload', fab: true },
    { id: 'creator-earnings', icon: 'payments',     href: '/creator/earnings', label: 'Earnings' },
    { id: 'profile',          icon: 'person',       href: '/profile',          label: 'Profile' },
  ]

  const tabs = isCreator ? creatorTabs : buyerTabs

  return (
    <nav
      className="fixed bottom-4 z-50 flex items-center justify-around px-2"
      style={{
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(calc(100% - 32px), 398px)',
        height: 64,
        background: 'rgba(255,255,255,.78)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        border: '1px solid rgba(255,255,255,.55)',
        borderRadius: 9999,
        boxShadow: '0 8px 32px rgba(29,27,25,.12), 0 2px 8px rgba(29,27,25,.06)',
      }}
    >
      {tabs.map(tab => {
        if (tab.fab) {
          return (
            <Link key={tab.id} href={tab.href}
              className="flex items-center justify-center rounded-full transition-transform active:scale-90"
              style={{
                width: 46, height: 46,
                background: 'linear-gradient(135deg,#FF6B4A,#FF4E8C)',
                boxShadow: '0 4px 16px rgba(255,78,140,.40)',
              }}>
              <span className="material-symbols-outlined text-white text-2xl">add</span>
            </Link>
          )
        }
        const isActive = active === tab.id
        return (
          <Link key={tab.id} href={tab.href}
            className="flex flex-col items-center justify-center px-3 py-2 relative">
            <span
              className="material-symbols-outlined text-[22px] transition-all"
              style={{
                color: isActive ? '#FF4E8C' : '#9B9B9B',
                fontVariationSettings: isActive ? "'FILL' 1,'wght' 400" : "'FILL' 0,'wght' 300",
              }}>
              {tab.icon}
            </span>
            {isActive && (
              <div className="absolute bottom-1 w-1 h-1 rounded-full"
                style={{ background: 'linear-gradient(135deg,#FF6B4A,#FF4E8C)' }}/>
            )}
          </Link>
        )
      })}
    </nav>
  )
}
