-- ============================================================
-- CLIPORRA DATABASE SCHEMA
-- Paste this entire file into Supabase → SQL Editor → Run
-- ============================================================

-- Enable extensions
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm"; -- for full-text search

-- ──────────────────────────────────────────────────────────────
-- PROFILES (extends Supabase auth.users)
-- ──────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique,
  display_name text,
  bio text,
  avatar_url text,
  role text not null default 'buyer' check (role in ('buyer', 'creator', 'admin')),
  niche_prefs text[] default '{}',
  instagram_url text,
  is_verified boolean default false,
  follower_count integer default 0,
  total_sales integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.raw_user_meta_data->>'role', 'buyer')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ──────────────────────────────────────────────────────────────
-- FOLLOWS
-- ──────────────────────────────────────────────────────────────
create table public.follows (
  follower_id uuid references public.profiles(id) on delete cascade,
  following_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (follower_id, following_id)
);

alter table public.follows enable row level security;

create policy "Follows viewable by all" on public.follows for select using (true);
create policy "Users manage own follows" on public.follows
  for all using (auth.uid() = follower_id);

-- ──────────────────────────────────────────────────────────────
-- VIDEOS
-- ──────────────────────────────────────────────────────────────
create table public.videos (
  id uuid default uuid_generate_v4() primary key,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  product_name text not null,
  brand_name text,
  niche text not null,
  content_type text check (content_type in ('unboxing','review','tutorial','lifestyle','demo')),
  -- Storage
  video_key text,               -- Supabase Storage object key (watermarked preview)
  raw_video_key text,           -- Full quality, delivered after purchase
  thumbnail_key text,
  duration_seconds integer,
  resolution text default '1080p',
  -- Pricing (in INR paise for precision)
  price_personal integer not null default 0,       -- ₹ x 100
  price_commercial integer not null default 0,
  price_paid_ads integer not null default 0,
  -- Status
  status text not null default 'pending' check (status in ('pending','approved','rejected','live')),
  rejection_reason text,
  -- Metrics
  view_count integer default 0,
  save_count integer default 0,
  sale_count integer default 0,
  -- Search
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(product_name,'')), 'B') ||
    setweight(to_tsvector('english', coalesce(niche,'')), 'C') ||
    setweight(to_tsvector('english', coalesce(description,'')), 'D')
  ) stored,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index videos_search_idx on public.videos using gin(search_vector);
create index videos_niche_idx on public.videos(niche);
create index videos_status_idx on public.videos(status);
create index videos_creator_idx on public.videos(creator_id);

alter table public.videos enable row level security;

create policy "Live videos viewable by all" on public.videos
  for select using (status = 'live' or auth.uid() = creator_id);

create policy "Creators insert own videos" on public.videos
  for insert with check (auth.uid() = creator_id);

create policy "Creators update own videos" on public.videos
  for update using (auth.uid() = creator_id);

-- ──────────────────────────────────────────────────────────────
-- SAVES (bookmarks)
-- ──────────────────────────────────────────────────────────────
create table public.saves (
  user_id uuid references public.profiles(id) on delete cascade,
  video_id uuid references public.videos(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, video_id)
);

alter table public.saves enable row level security;
create policy "Users see own saves" on public.saves for select using (auth.uid() = user_id);
create policy "Users manage own saves" on public.saves for all using (auth.uid() = user_id);

-- ──────────────────────────────────────────────────────────────
-- PURCHASES
-- ──────────────────────────────────────────────────────────────
create table public.purchases (
  id uuid default uuid_generate_v4() primary key,
  buyer_id uuid references public.profiles(id) not null,
  video_id uuid references public.videos(id) not null,
  creator_id uuid references public.profiles(id) not null,
  license_type text not null check (license_type in ('personal','commercial','paid_ads')),
  amount_paise integer not null,          -- total buyer paid
  platform_fee_paise integer not null,    -- Cliporra's cut (20%)
  creator_payout_paise integer not null,  -- creator receives (80%)
  -- Payment
  razorpay_order_id text unique,
  razorpay_payment_id text,
  payment_status text default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  -- Escrow
  escrow_status text default 'held' check (escrow_status in ('held','released','refunded')),
  escrow_release_at timestamptz,
  -- Download
  download_count integer default 0,
  max_downloads integer default 5,
  created_at timestamptz default now()
);

create index purchases_buyer_idx on public.purchases(buyer_id);
create index purchases_creator_idx on public.purchases(creator_id);
create index purchases_video_idx on public.purchases(video_id);

alter table public.purchases enable row level security;

create policy "Buyers see own purchases" on public.purchases
  for select using (auth.uid() = buyer_id or auth.uid() = creator_id);

create policy "System inserts purchases" on public.purchases
  for insert with check (auth.uid() = buyer_id);

-- ──────────────────────────────────────────────────────────────
-- EARNINGS (creator wallet)
-- ──────────────────────────────────────────────────────────────
create table public.earnings (
  id uuid default uuid_generate_v4() primary key,
  creator_id uuid references public.profiles(id) not null,
  purchase_id uuid references public.purchases(id) not null,
  amount_paise integer not null,
  status text default 'pending' check (status in ('pending','available','withdrawn')),
  available_at timestamptz,               -- 48h after purchase
  withdrawn_at timestamptz,
  created_at timestamptz default now()
);

alter table public.earnings enable row level security;
create policy "Creators see own earnings" on public.earnings
  for select using (auth.uid() = creator_id);

-- ──────────────────────────────────────────────────────────────
-- PAYOUTS
-- ──────────────────────────────────────────────────────────────
create table public.payouts (
  id uuid default uuid_generate_v4() primary key,
  creator_id uuid references public.profiles(id) not null,
  amount_paise integer not null,
  bank_account_last4 text,
  status text default 'processing' check (status in ('processing','paid','failed')),
  razorpay_payout_id text,
  created_at timestamptz default now()
);

alter table public.payouts enable row level security;
create policy "Creators see own payouts" on public.payouts
  for select using (auth.uid() = creator_id);

-- ──────────────────────────────────────────────────────────────
-- DISPUTES
-- ──────────────────────────────────────────────────────────────
create table public.disputes (
  id uuid default uuid_generate_v4() primary key,
  purchase_id uuid references public.purchases(id) not null,
  raised_by uuid references public.profiles(id) not null,
  issue_type text not null,
  description text not null,
  screenshot_key text,
  status text default 'open' check (status in ('open','investigating','resolved','closed')),
  resolution text,
  created_at timestamptz default now(),
  resolved_at timestamptz
);

alter table public.disputes enable row level security;
create policy "Parties see own disputes" on public.disputes
  for select using (auth.uid() = raised_by);
create policy "Users raise own disputes" on public.disputes
  for insert with check (auth.uid() = raised_by);

-- ──────────────────────────────────────────────────────────────
-- NOTIFICATIONS
-- ──────────────────────────────────────────────────────────────
create table public.notifications (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  type text not null,   -- 'sale', 'approved', 'rejected', 'payout', 'follow', 'download'
  title text not null,
  body text not null,
  data jsonb default '{}',
  is_read boolean default false,
  created_at timestamptz default now()
);

create index notifs_user_idx on public.notifications(user_id, is_read);
alter table public.notifications enable row level security;
create policy "Users see own notifications" on public.notifications
  for select using (auth.uid() = user_id);
create policy "Users update own notifications" on public.notifications
  for update using (auth.uid() = user_id);

-- ──────────────────────────────────────────────────────────────
-- ADMIN REVIEW QUEUE VIEW
-- ──────────────────────────────────────────────────────────────
create or replace view public.admin_review_queue as
  select
    v.id,
    v.title,
    v.niche,
    v.content_type,
    v.status,
    v.created_at,
    v.video_key,
    v.thumbnail_key,
    v.resolution,
    p.display_name as creator_name,
    p.is_verified as creator_verified,
    p.total_sales as creator_sales
  from public.videos v
  join public.profiles p on p.id = v.creator_id
  where v.status = 'pending'
  order by v.created_at asc;

-- ──────────────────────────────────────────────────────────────
-- USEFUL FUNCTIONS
-- ──────────────────────────────────────────────────────────────

-- Search videos by text
create or replace function public.search_videos(query text, niche_filter text default null)
returns setof public.videos language sql stable as $$
  select * from public.videos
  where
    status = 'live'
    and (niche_filter is null or niche = niche_filter)
    and (query is null or query = '' or search_vector @@ plainto_tsquery('english', query))
  order by ts_rank(search_vector, plainto_tsquery('english', coalesce(query,''))) desc,
           sale_count desc
  limit 50;
$$;

-- Get creator earnings summary
create or replace function public.get_creator_earnings_summary(p_creator_id uuid)
returns json language plpgsql security definer as $$
declare
  result json;
begin
  select json_build_object(
    'total_earned', coalesce(sum(amount_paise) filter (where status in ('available','withdrawn')), 0),
    'pending', coalesce(sum(amount_paise) filter (where status = 'pending'), 0),
    'available', coalesce(sum(amount_paise) filter (where status = 'available'), 0),
    'withdrawn', coalesce(sum(amount_paise) filter (where status = 'withdrawn'), 0)
  ) into result
  from public.earnings
  where creator_id = p_creator_id;
  return result;
end;
$$;

-- Release escrow after 48h (call this via cron or manually)
create or replace function public.release_escrow()
returns void language plpgsql security definer as $$
begin
  -- Mark purchases as released
  update public.purchases
  set escrow_status = 'released'
  where escrow_status = 'held'
    and escrow_release_at <= now()
    and payment_status = 'paid';

  -- Make earnings available
  update public.earnings e
  set status = 'available'
  from public.purchases p
  where e.purchase_id = p.id
    and p.escrow_status = 'released'
    and e.status = 'pending';
end;
$$;

-- ──────────────────────────────────────────────────────────────
-- STORAGE BUCKETS
-- Run in Supabase → Storage after schema
-- ──────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('videos-preview', 'videos-preview', true, 104857600, array['video/mp4','video/quicktime','video/webm']),
  ('videos-raw', 'videos-raw', false, 524288000, array['video/mp4','video/quicktime','video/webm']),
  ('thumbnails', 'thumbnails', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp']),
  ('dispute-screenshots', 'dispute-screenshots', false, 10485760, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Storage policies
create policy "Anyone can view preview videos" on storage.objects
  for select using (bucket_id = 'videos-preview');

create policy "Anyone can view thumbnails" on storage.objects
  for select using (bucket_id = 'thumbnails');

create policy "Anyone can view avatars" on storage.objects
  for select using (bucket_id = 'avatars');

create policy "Creators upload their own videos" on storage.objects
  for insert with check (
    bucket_id in ('videos-preview', 'videos-raw', 'thumbnails')
    and auth.role() = 'authenticated'
  );

create policy "Buyers download purchased raw videos" on storage.objects
  for select using (
    bucket_id = 'videos-raw'
    and auth.role() = 'authenticated'
  );

-- ──────────────────────────────────────────────────────────────
-- SEED DATA (optional — remove in production)
-- ──────────────────────────────────────────────────────────────
-- Insert demo niches reference (used by frontend)
create table if not exists public.niches (
  slug text primary key,
  label text not null,
  emoji text not null,
  color text not null
);

insert into public.niches (slug, label, emoji, color) values
  ('skincare', 'Skincare', '🧴', '#FF9B6B'),
  ('kitchen', 'Kitchen', '🍳', '#6BA8FF'),
  ('fitness', 'Fitness', '💪', '#6BDFAA'),
  ('fashion', 'Fashion', '👗', '#FF6BAA'),
  ('tech', 'Tech', '📱', '#C46BFF'),
  ('food', 'Food', '🥗', '#FFD06B'),
  ('travel', 'Travel', '✈️', '#6BD4FF'),
  ('home', 'Home', '🏠', '#A8E6A3'),
  ('supplements', 'Supplements', '💊', '#FFB347'),
  ('baby', 'Baby', '🍼', '#FFE4E1'),
  ('pets', 'Pets', '🐾', '#C8A2C8'),
  ('auto', 'Auto', '🚗', '#B0C4DE')
on conflict (slug) do nothing;

-- Enable realtime for notifications
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.purchases;
