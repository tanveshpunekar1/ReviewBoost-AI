create table if not exists public.profiles (
  id text primary key,
  email text unique not null,
  name text not null,
  plan text not null default 'FREE' check (plan in ('FREE', 'PRO', 'BUSINESS')),
  auth_provider text not null default 'supabase',
  avatar_url text,
  subscription_id text,
  stripe_status text default 'none',
  created_at timestamptz not null default now()
);

create table if not exists public.businesses (
  id text primary key,
  owner_id text not null references public.profiles(id) on delete cascade,
  name text not null,
  google_review_link text not null,
  category text not null,
  logo_url text,
  theme_color jsonb not null default '{"primary":"#6366f1","secondary":"#1e1b4b","background":"#faf5ff"}',
  welcome_message text not null,
  enable_nfc boolean not null default true,
  enable_whatsapp boolean not null default false,
  whatsapp_phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.review_templates (
  id text primary key,
  business_id text not null references public.businesses(id) on delete cascade,
  text text not null,
  style text not null default 'short',
  language text not null default 'en',
  clicks integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.analytics_events (
  id text primary key,
  business_id text not null references public.businesses(id) on delete cascade,
  type text not null check (type in ('scan', 'click', 'private_feedback')),
  template_id text references public.review_templates(id) on delete set null,
  platform text,
  created_at timestamptz not null default now()
);

create table if not exists public.private_feedbacks (
  id text primary key,
  business_id text not null references public.businesses(id) on delete cascade,
  customer_name text not null default 'Anonymous Patron',
  customer_contact text,
  rating integer not null check (rating between 1 and 5),
  comments text,
  status text not null default 'pending' check (status in ('pending', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.review_templates enable row level security;
alter table public.analytics_events enable row level security;
alter table public.private_feedbacks enable row level security;

create policy "Profiles are readable by owner" on public.profiles
  for select using (auth.jwt() ->> 'email' = email);

create policy "Businesses are readable by owner" on public.businesses
  for select using (
    exists (
      select 1 from public.profiles
      where profiles.id = businesses.owner_id
      and profiles.email = auth.jwt() ->> 'email'
    )
  );
