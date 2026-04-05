'use client'
// app/onboarding/creator/page.tsx
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

const NICHES = [
  { slug:'skincare', emoji:'🧴' }, { slug:'kitchen',  emoji:'🍳' },
  { slug:'fitness',  emoji:'💪' }, { slug:'fashion',  emoji:'👗' },
  { slug:'tech',     emoji:'📱' }, { slug:'food',     emoji:'🥗' },
  { slug:'travel',   emoji:'✈️' }, { slug:'home',     emoji:'🏠' },
  { slug:'supplements', emoji:'💊' }, { slug:'baby', emoji:'🍼' },
  { slug:'pets',     emoji:'🐾' }, { slug:'auto',     emoji:'🚗' },
]

export default function CreatorOnboardingPage() {
  const supabase = createClient()
  const router = useRouter()
  const avatarRef = useRef<HTMLInputElement>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [instagram, setInstagram] = useState('')
  const [niches, setNiches] = useState<Set<string>>(new Set(['skincare']))
  const [saving, setSaving] = useState(false)

  function toggleNiche(slug: string) {
    setNiches(prev => {
      const s = new Set(prev)
      s.has(slug) ? s.delete(slug) : s.add(slug)
      return s
    })
  }

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  async function handleComplete() {
    if (!displayName.trim()) { toast.error('Please enter your display name'); return }
    if (niches.size === 0) { toast.error('Select at least one niche'); return }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }

    let avatarUrl: string | null = null

    // Upload avatar if provided
    if (avatarFile) {
      const ext = avatarFile.name.split('.').pop() ?? 'jpg'
      const key = `${user.id}/avatar.${ext}`
      const { error } = await supabase.storage
        .from('avatars')
        .upload(key, avatarFile, { contentType: avatarFile.type, upsert: true })
      if (!error) {
        const { data } = supabase.storage.from('avatars').getPublicUrl(key)
        avatarUrl = data.publicUrl
      }
    }

    const { error } = await supabase.from('profiles').update({
      display_name: displayName.trim(),
      bio: bio.trim() || null,
      instagram_url: instagram.trim() || null,
      niche_prefs: Array.from(niches),
      role: 'creator',
      ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
    }).eq('id', user.id)

    if (error) { toast.error(error.message); setSaving(false); return }

    toast.success('Profile created!')
    router.push('/creator')
  }

  return (
    <div className="app-shell flex flex-col overflow-y-auto" style={{ paddingBottom: 100 }}>
      {/* Progress */}
      <div className="px-6 pt-8 pb-3 flex items-center gap-3">
        <div className="flex-1 flex gap-2">
          <div className="h-1.5 flex-1 rounded-full grad"/>
          <div className="h-1.5 flex-1 rounded-full grad"/>
        </div>
        <span className="text-[11px] text-[var(--t3)] font-semibold whitespace-nowrap">Step 2 of 2</span>
      </div>

      <div className="px-6 pb-4">
        <h1 className="text-[28px] font-bold">Set up your profile</h1>
      </div>

      <div className="px-6 flex flex-col gap-5">
        {/* Avatar */}
        <div className="flex flex-col items-center gap-2">
          <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
          <div
            onClick={() => avatarRef.current?.click()}
            className="w-22 h-22 rounded-full flex items-center justify-center cursor-pointer overflow-hidden"
            style={{ width: 88, height: 88, border: '2px dashed rgba(255,107,74,.4)', background: 'rgba(255,255,255,.15)' }}>
            {avatarPreview ? (
              <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <span className="material-symbols-outlined text-3xl" style={{ color: 'var(--a1)' }}>add_a_photo</span>
            )}
          </div>
          <span className="text-xs text-[var(--t3)]">Add photo</span>
        </div>

        {/* Fields */}
        <input className="input-glass" type="text" placeholder="Display name *"
          value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={50} />

        <div className="relative">
          <textarea
            className="glass rounded-[18px] px-4 py-3.5 text-sm resize-none outline-none w-full"
            style={{ border: '1px solid rgba(255,255,255,.38)', fontFamily: 'inherit', color: 'var(--t1)', background: 'rgba(255,255,255,.28)', minHeight: 90 }}
            placeholder="Bio"
            rows={3}
            maxLength={150}
            value={bio}
            onChange={e => setBio(e.target.value)}
          />
          <span className="absolute bottom-3 right-4 text-[10px] text-[var(--t3)]">{bio.length}/150</span>
        </div>

        <div className="input-glass flex items-center gap-2.5 h-12">
          <span className="material-symbols-outlined text-xl text-[var(--t3)]">link</span>
          <input type="url" placeholder="Instagram / portfolio link"
            className="flex-1 bg-transparent border-none outline-none text-sm"
            style={{ fontFamily: 'inherit', color: 'var(--t1)' }}
            value={instagram} onChange={e => setInstagram(e.target.value)} />
        </div>

        {/* Niche grid */}
        <div>
          <h3 className="text-sm font-bold mb-3">Your content niches</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {NICHES.map(n => {
              const isSel = niches.has(n.slug)
              return (
                <button key={n.slug} onClick={() => toggleNiche(n.slug)}
                  className="flex flex-col items-center gap-1.5 rounded-[16px] py-3.5 px-2 transition-all"
                  style={isSel
                    ? { border: '2px solid var(--a1)', background: 'rgba(255,107,74,.06)', fontFamily: 'inherit', cursor: 'pointer' }
                    : { border: '1px solid rgba(255,255,255,.35)', background: 'rgba(255,255,255,.18)', backdropFilter: 'blur(16px)', fontFamily: 'inherit', cursor: 'pointer' }
                  }>
                  <span style={{ fontSize: 24 }}>{n.emoji}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--t1)', textTransform: 'capitalize' }}>{n.slug}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="fixed bottom-0 z-50 px-6 pb-10 pt-4 w-full max-w-[430px]"
        style={{ left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(to top, #FDF8F3 70%, transparent)' }}>
        <button onClick={handleComplete} disabled={saving} className="btn-primary h-14 text-base">
          {saving ? 'Setting up…' : 'Complete setup'}
        </button>
      </div>
    </div>
  )
}
