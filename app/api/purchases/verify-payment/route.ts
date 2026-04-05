// app/api/purchases/verify-payment/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import crypto from 'crypto'

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json()

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id
    const expectedSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest('hex')

    if (expectedSig !== razorpay_signature) {
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 })
    }

    const admin = createAdminClient()

    // Fetch the purchase
    const { data: purchase } = await admin
      .from('purchases')
      .select('*')
      .eq('razorpay_order_id', razorpay_order_id)
      .single()

    if (!purchase) return NextResponse.json({ error: 'Purchase not found' }, { status: 404 })
    if (purchase.buyer_id !== user.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })

    // Mark as paid
    await admin.from('purchases').update({
      payment_status: 'paid',
      razorpay_payment_id,
    }).eq('id', purchase.id)

    // Create earnings record (pending for 48h)
    await admin.from('earnings').insert({
      creator_id: purchase.creator_id,
      purchase_id: purchase.id,
      amount_paise: purchase.creator_payout_paise,
      status: 'pending',
      available_at: purchase.escrow_release_at,
    })

    // Increment sale count on video
    const { data: video } = await admin
      .from('videos')
      .select('sale_count')
      .eq('id', purchase.video_id)
      .single()

    await admin.from('videos').update({ sale_count: (video?.sale_count ?? 0) + 1 })
      .eq('id', purchase.video_id)

    // Notify creator
    await admin.from('notifications').insert({
      user_id: purchase.creator_id,
      type: 'sale',
      title: 'New sale! 🎉',
      body: `Someone bought your video (${purchase.license_type} license) — ₹${purchase.creator_payout_paise / 100} coming your way.`,
      data: { purchase_id: purchase.id, video_id: purchase.video_id },
    })

    // Notify buyer
    await admin.from('notifications').insert({
      user_id: purchase.buyer_id,
      type: 'download',
      title: 'Purchase complete!',
      body: 'Your video is ready to download.',
      data: { purchase_id: purchase.id },
    })

    return NextResponse.json({ purchaseId: purchase.id })
  } catch (e: any) {
    console.error('verify-payment error:', e)
    return NextResponse.json({ error: e.message ?? 'Server error' }, { status: 500 })
  }
}
