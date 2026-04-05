// app/api/purchases/create-order/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import Razorpay from 'razorpay'

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
})

const PLATFORM_FEE = Number(process.env.NEXT_PUBLIC_PLATFORM_FEE_PERCENT ?? 20) / 100

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { videoId, licenseType } = await req.json()
    if (!videoId || !licenseType) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

    // Fetch video
    const { data: video } = await supabase
      .from('videos')
      .select('id, creator_id, title, price_personal, price_commercial, price_paid_ads, status')
      .eq('id', videoId)
      .single()

    if (!video || video.status !== 'live') {
      return NextResponse.json({ error: 'Video not available' }, { status: 404 })
    }

    // Check for existing purchase
    const { data: existing } = await supabase
      .from('purchases')
      .select('id')
      .eq('buyer_id', user.id)
      .eq('video_id', videoId)
      .eq('payment_status', 'paid')
      .maybeSingle()

    if (existing) return NextResponse.json({ error: 'Already purchased' }, { status: 409 })

    const priceMap: Record<string, number> = {
      personal: video.price_personal,
      commercial: video.price_commercial,
      paid_ads: video.price_paid_ads,
    }
    const amountPaise = priceMap[licenseType]
    if (!amountPaise) return NextResponse.json({ error: 'Invalid license type' }, { status: 400 })

    const platformFeePaise = Math.round(amountPaise * PLATFORM_FEE)
    const creatorPayoutPaise = amountPaise - platformFeePaise

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: amountPaise,    // already in paise
      currency: 'INR',
      receipt: `clq_${Date.now()}`,
      notes: { videoId, licenseType, buyerId: user.id },
    })

    // Create pending purchase record
    const admin = createAdminClient()
    const escrowReleaseAt = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()

    const { data: purchase, error } = await admin.from('purchases').insert({
      buyer_id: user.id,
      video_id: videoId,
      creator_id: video.creator_id,
      license_type: licenseType,
      amount_paise: amountPaise,
      platform_fee_paise: platformFeePaise,
      creator_payout_paise: creatorPayoutPaise,
      razorpay_order_id: order.id,
      payment_status: 'pending',
      escrow_status: 'held',
      escrow_release_at: escrowReleaseAt,
    }).select().single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      purchaseId: purchase.id,
    })
  } catch (e: any) {
    console.error('create-order error:', e)
    return NextResponse.json({ error: e.message ?? 'Server error' }, { status: 500 })
  }
}
