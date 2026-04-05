# Cliporra — Setup Guide

## 1. Run the database schema (5 minutes)

1. Go to https://supabase.com → your project
2. Click **SQL Editor** in the left sidebar
3. Click **New query**
4. Paste the entire contents of `supabase/schema.sql`
5. Click **Run** (green button)
6. You should see "Success. No rows returned."

This creates all tables, RLS policies, storage buckets, functions, and seed data in one shot.

---

## 2. Get your service role key

1. Supabase → **Project Settings** (gear icon) → **API**
2. Copy the `service_role` key (it starts with `eyJ...`)
3. Open `.env.local` and paste it as `SUPABASE_SERVICE_ROLE_KEY`

> ⚠️ Never commit this key. It bypasses RLS.

---

## 3. Set up Razorpay (5 minutes, free)

1. Go to https://razorpay.com → Sign up (free)
2. Dashboard → **Settings** → **API Keys** → Generate test keys
3. Copy **Key ID** and **Key Secret**
4. Paste into `.env.local`:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxx
   RAZORPAY_KEY_SECRET=xxxxx
   NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxx
   ```

Test mode works with no real money. Use Razorpay's test card:
- Card: `4111 1111 1111 1111`
- Expiry: any future date
- CVV: any 3 digits
- OTP: `1234`

---

## 4. Install and run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 — you should see the Cliporra splash screen.

---

## 5. Deploy to Vercel (free, 2 minutes)

```bash
npm install -g vercel
vercel deploy
```

When prompted:
- Link to existing project? **No**
- Project name: `cliporra`
- Framework: **Next.js** (auto-detected)

Then add environment variables in Vercel dashboard:
- Go to your project → **Settings** → **Environment Variables**
- Add all variables from `.env.local`

Your app will be live at `https://cliporra.vercel.app` (or similar).

---

## 6. Set up Google OAuth (optional, 10 minutes)

1. https://console.cloud.google.com → New project
2. APIs & Services → Credentials → Create OAuth client ID
3. Application type: Web application
4. Authorized redirect URIs: `https://eckneygfuopnpqfmhzlg.supabase.co/auth/v1/callback`
5. Copy Client ID and Secret
6. Supabase → **Authentication** → **Providers** → **Google** → paste keys

---

## 7. Make yourself an admin

After signing up on the app, run this in Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'your@email.com');
```

Then go to `/admin` to review creator video submissions.

---

## App flow

```
User opens app → Splash → Signup/Login → Onboarding
                                           ↓
Buyer → Home feed → Video detail → Checkout (Razorpay) → Confirmation → Download

Creator → Dashboard → Upload video → Pending review → Admin approves → Live
                   → Earnings → Withdraw
```

---

## File structure

```
cliporra/
├── app/
│   ├── splash/          ← Landing page
│   ├── login/           ← Auth
│   ├── signup/          ← Auth
│   ├── home/            ← Buyer feed
│   ├── search/          ← AI search
│   ├── video/[id]/      ← Video detail + purchase
│   ├── confirmation/    ← Post-purchase
│   ├── purchases/       ← My library
│   ├── notifications/   ← Real-time
│   ├── profile/         ← Settings
│   ├── creator/         ← Creator dashboard
│   │   ├── upload/      ← Video upload
│   │   ├── videos/      ← Manage videos
│   │   └── earnings/    ← Payouts
│   └── api/
│       ├── purchases/
│       │   ├── create-order/    ← Razorpay order
│       │   ├── verify-payment/  ← Signature check + unlock
│       │   └── download/[id]/   ← Secure download
│       └── videos/
│           └── upload/          ← Video upload to Supabase Storage
├── components/
│   ├── video/VideoCard.tsx      ← Reusable card
│   └── layout/TabBar.tsx        ← Floating nav
├── lib/supabase/
│   ├── client.ts        ← Browser client
│   ├── server.ts        ← Server client + admin
│   └── types.ts         ← Full TypeScript types
├── supabase/
│   └── schema.sql       ← PASTE THIS FIRST
└── .env.local           ← Your keys go here
```
