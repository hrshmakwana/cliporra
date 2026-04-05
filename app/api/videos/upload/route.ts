// app/api/videos/upload/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Verify creator role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'creator' && profile?.role !== 'admin') {
      return NextResponse.json({ error: 'Creator account required' }, { status: 403 })
    }

    const formData = await req.formData()
    const videoFile = formData.get('video') as File | null
    const thumbnailFile = formData.get('thumbnail') as File | null
    const meta = JSON.parse(formData.get('meta') as string ?? '{}')

    if (!videoFile) return NextResponse.json({ error: 'No video file' }, { status: 400 })

    const admin = createAdminClient()
    const ext = videoFile.name.split('.').pop() ?? 'mp4'
    const videoKey = `${user.id}/${Date.now()}.${ext}`
    const thumbKey = thumbnailFile ? `${user.id}/${Date.now()}-thumb.jpg` : null

    // Upload preview video to public bucket
    const { error: videoErr } = await admin.storage
      .from('videos-preview')
      .upload(videoKey, videoFile, { contentType: videoFile.type, upsert: false })

    if (videoErr) return NextResponse.json({ error: videoErr.message }, { status: 500 })

    // Upload thumbnail if provided
    if (thumbnailFile && thumbKey) {
      await admin.storage.from('thumbnails').upload(thumbKey, thumbnailFile, { contentType: 'image/jpeg', upsert: false })
    }

    // Create video record (pending review)
    const { data: video, error: dbErr } = await admin.from('videos').insert({
      creator_id: user.id,
      title: meta.title,
      description: meta.description,
      product_name: meta.productName,
      brand_name: meta.brandName,
      niche: meta.niche,
      content_type: meta.contentType,
      video_key: videoKey,
      raw_video_key: videoKey, // same for now; in production use a separate raw upload
      thumbnail_key: thumbKey,
      price_personal: Math.round((meta.pricePersonal ?? 0) * 100),
      price_commercial: Math.round((meta.priceCommercial ?? 0) * 100),
      price_paid_ads: Math.round((meta.pricePaidAds ?? 0) * 100),
      status: 'pending',
    }).select().single()

    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })

    // Notify admins (notify all admin users — simplified)
    const { data: admins } = await admin.from('profiles').select('id').eq('role', 'admin')
    if (admins?.length) {
      await admin.from('notifications').insert(
        admins.map(a => ({
          user_id: a.id,
          type: 'review',
          title: 'New video submitted',
          body: `"${meta.title}" needs review.`,
          data: { video_id: video.id },
        }))
      )
    }

    return NextResponse.json({ videoId: video.id })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
