'use client'
// app/creator/upload/page.tsx
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { TabBar } from '@/components/layout/TabBar'

const NICHES = ['skincare','kitchen','fitness','fashion','tech','food','travel','home','supplements','baby','pets','auto']
const CONTENT_TYPES = ['unboxing','review','tutorial','lifestyle','demo']

export default function UploadPage() {
  const router = useRouter()
  const videoRef = useRef<HTMLInputElement>(null)
  const thumbRef = useRef<HTMLInputElement>(null)

  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [thumbFile, setThumbFile] = useState<File | null>(null)
  const [form, setForm] = useState({
    title: '', description: '', productName: '', brandName: '',
    niche: '', contentType: 'review',
    pricePersonal: '', priceCommercial: '', pricePaidAds: '',
  })
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)

  function set(k: string, v: string) { setForm(f => ({ ...f, [k]: v })) }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!videoFile) { toast.error('Please select a video file'); return }
    if (!form.title || !form.productName || !form.niche) { toast.error('Fill in required fields'); return }
    if (!form.pricePersonal || !form.priceCommercial || !form.pricePaidAds) {
      toast.error('Set all three prices'); return
    }

    setUploading(true)
    const fd = new FormData()
    fd.append('video', videoFile)
    if (thumbFile) fd.append('thumbnail', thumbFile)
    fd.append('meta', JSON.stringify({
      ...form,
      pricePersonal: Number(form.pricePersonal),
      priceCommercial: Number(form.priceCommercial),
      pricePaidAds: Number(form.pricePaidAds),
    }))

    try {
      const res = await fetch('/api/videos/upload', { method: 'POST', body: fd })
      const { videoId, error } = await res.json()
      if (error) { toast.error(error); return }
      toast.success('Video submitted for review!')
      router.push('/creator/videos')
    } catch {
      toast.error('Upload failed. Try again.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="app-shell flex flex-col">
      {/* Header */}
      <div className="glass-heavy px-4 py-3 flex items-center gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,.3)' }}>
        <button onClick={() => router.back()} className="glass w-9 h-9 rounded-full flex items-center justify-center">
          <span className="material-symbols-outlined text-xl text-[var(--t1)]">arrow_back</span>
        </button>
        <span className="text-xl font-bold">New Video</span>
      </div>

      <div className="scroller pb-safe">
        <form onSubmit={handleSubmit} className="px-4 pt-4 pb-8 flex flex-col gap-6">
          {/* Upload area */}
          <div onClick={() => videoRef.current?.click()}
            className="border-2 border-dashed rounded-[20px] p-10 flex flex-col items-center gap-3 cursor-pointer transition-all"
            style={{ borderColor: 'rgba(0,0,0,.12)', background: videoFile ? 'rgba(255,107,74,.05)' : 'transparent' }}>
            <input ref={videoRef} type="file" accept="video/mp4,video/quicktime,video/webm" className="hidden"
              onChange={e => setVideoFile(e.target.files?.[0] ?? null)} />
            <div className="grad w-14 h-14 rounded-full flex items-center justify-center" style={{ boxShadow: '0 4px 16px rgba(255,78,140,.25)' }}>
              <span className="material-symbols-outlined text-white text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>video_camera_back</span>
            </div>
            <div className="text-center">
              <div className="text-sm font-bold">{videoFile ? videoFile.name : 'Tap to select video'}</div>
              <div className="text-xs text-[var(--t3)] mt-1">Minimum 1080p · Max 500MB</div>
            </div>
            {videoFile && (
              <div className="text-xs text-[var(--a1)] font-semibold">
                {(videoFile.size / 1024 / 1024).toFixed(1)} MB selected
              </div>
            )}
          </div>

          {/* Thumbnail */}
          <div onClick={() => thumbRef.current?.click()} className="flex items-center gap-3 cursor-pointer glass rounded-[16px] p-3">
            <input ref={thumbRef} type="file" accept="image/*" className="hidden"
              onChange={e => setThumbFile(e.target.files?.[0] ?? null)} />
            {thumbFile ? (
              <img src={URL.createObjectURL(thumbFile)} className="w-16 h-16 rounded-xl object-cover" alt="thumb"/>
            ) : (
              <div className="w-16 h-16 rounded-xl bg-black/5 flex items-center justify-center">
                <span className="material-symbols-outlined text-[var(--t3)]">add_photo_alternate</span>
              </div>
            )}
            <div>
              <div className="text-sm font-semibold">{thumbFile ? thumbFile.name : 'Add thumbnail'}</div>
              <div className="text-xs text-[var(--t3)]">Optional · JPG or PNG</div>
            </div>
          </div>

          {/* Details */}
          <div className="flex flex-col gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--t3)]">Video details</p>
            <input className="input-glass" type="text" placeholder="Video title *" value={form.title} onChange={e => set('title', e.target.value)} required />
            <input className="input-glass" type="text" placeholder="Product name *" value={form.productName} onChange={e => set('productName', e.target.value)} required />
            <input className="input-glass" type="text" placeholder="Brand shown (optional)" value={form.brandName} onChange={e => set('brandName', e.target.value)} />

            {/* Niche */}
            <select className="input-glass" value={form.niche} onChange={e => set('niche', e.target.value)} required style={{ cursor: 'pointer' }}>
              <option value="">Select niche *</option>
              {NICHES.map(n => <option key={n} value={n}>{n.charAt(0).toUpperCase() + n.slice(1)}</option>)}
            </select>
          </div>

          {/* Content type */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--t3)] mb-2">Content type</p>
            <div className="flex flex-wrap gap-2">
              {CONTENT_TYPES.map(ct => (
                <button key={ct} type="button" onClick={() => set('contentType', ct)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${form.contentType === ct ? 'chip-active' : 'chip-inactive'}`}>
                  {ct.charAt(0).toUpperCase() + ct.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <textarea className="glass rounded-[16px] px-4 py-3 text-sm resize-none outline-none"
            style={{ border: '1px solid rgba(255,255,255,.38)', fontFamily: 'inherit', color: 'var(--t1)', background: 'rgba(255,255,255,.28)' }}
            placeholder="Describe the content…" rows={3} value={form.description} onChange={e => set('description', e.target.value)} />

          {/* Pricing */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--t3)] mb-3">Set your prices (₹)</p>
            <div className="flex flex-col gap-2.5">
              {[
                { key: 'pricePersonal', label: 'Personal use' },
                { key: 'priceCommercial', label: 'Commercial use' },
                { key: 'pricePaidAds', label: 'Paid ads' },
              ].map(({ key, label }) => (
                <div key={key} className="input-glass flex items-center gap-2">
                  <span className="text-[var(--t2)] font-semibold">₹</span>
                  <input type="number" min="1" placeholder={label + ' *'}
                    className="flex-1 bg-transparent border-none outline-none text-sm"
                    style={{ fontFamily: 'inherit', color: 'var(--t1)' }}
                    value={(form as any)[key]} onChange={e => set(key, e.target.value)} />
                </div>
              ))}
            </div>
            <div className="glass rounded-[14px] p-3 flex gap-2.5 items-start mt-3">
              <span className="material-symbols-outlined text-lg flex-shrink-0" style={{ color: 'var(--a1)' }}>info</span>
              <span className="text-xs text-[var(--t2)] leading-relaxed">
                Cliporra takes 20%. You keep 80%. Prices shown in buyer's local currency.
              </span>
            </div>
          </div>

          {/* Submit */}
          <button type="submit" disabled={uploading} className="btn-primary h-14 text-base">
            {uploading ? `Uploading… ${progress}%` : 'Submit for review'}
          </button>
        </form>
      </div>
    </div>
  )
}
