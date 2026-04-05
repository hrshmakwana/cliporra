// app/api/purchases/download/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminClient()

  // Fetch purchase + video
  const { data: purchase } = await admin
    .from('purchases')
    .select('*, videos(raw_video_key, title)')
    .eq('id', params.id)
    .eq('buyer_id', user.id)
    .eq('payment_status', 'paid')
    .single()

  if (!purchase) return NextResponse.json({ error: 'Purchase not found' }, { status: 404 })
  if (purchase.download_count >= purchase.max_downloads) {
    return NextResponse.json({ error: 'Download limit reached. Contact support.' }, { status: 403 })
  }

  const rawKey = (purchase as any).videos?.raw_video_key
  if (!rawKey) return NextResponse.json({ error: 'Video file not available yet' }, { status: 404 })

  // Increment download count
  await admin.from('purchases').update({ download_count: purchase.download_count + 1 }).eq('id', params.id)

  // Generate signed URL (valid for 60 seconds)
  const { data: { signedUrl }, error } = await admin.storage
    .from('videos-raw')
    .createSignedUrl(rawKey, 60)

  if (error || !signedUrl) return NextResponse.json({ error: 'Could not generate download link' }, { status: 500 })

  return NextResponse.redirect(signedUrl)
}
