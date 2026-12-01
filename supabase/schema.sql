-- Silver Health Awareness Initiative
-- PostgreSQL Schema & Row Level Security (RLS) Policies for Supabase Deployments
-- Run this SQL inside the Supabase SQL Editor when deploying with Supabase Auth, Postgres, and Storage.

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. Admin Roles Table
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

create policy "Admins can view own admin record"
  on public.admin_users for select
  using (auth.uid() = user_id);

-- 2. Blog Posts Table
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 180),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  excerpt text not null check (char_length(excerpt) <= 600),
  content text not null,
  featured_image text not null default '',
  category text not null check (category in (
    'Preventive Health', 'Nutrition', 'Early Detection', 'Community Stories', 'Events & Outreach'
  )),
  tags text[] not null default '{}',
  author text not null default 'Silver Health Team',
  author_role text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled')),
  featured boolean not null default false,
  meta_title text not null default '',
  meta_description text not null default '',
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_status_published_at on public.posts(status, published_at desc);
create index if not exists idx_posts_slug on public.posts(slug);

alter table public.posts enable row level security;

create policy "Public can read published posts"
  on public.posts for select
  using (status = 'published' or (status = 'scheduled' and published_at <= now()) or public.is_admin());

create policy "Only admins can insert posts"
  on public.posts for insert
  with check (public.is_admin());

create policy "Only admins can update posts"
  on public.posts for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete posts"
  on public.posts for delete
  using (public.is_admin());

-- 3. Gallery Table
create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  thumbnail_url text not null,
  caption text not null check (char_length(caption) between 1 and 300),
  category text not null check (category in (
    'Health Screenings', 'School & Nutrition Programs', 'Community Outreach', 'Events & Partnerships'
  )),
  location text not null default '',
  event_date date,
  featured boolean not null default false,
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_gallery_sort on public.gallery(sort_order asc, created_at desc);

alter table public.gallery enable row level security;

create policy "Public can read published gallery items"
  on public.gallery for select
  using (published = true or public.is_admin());

create policy "Only admins can insert gallery items"
  on public.gallery for insert
  with check (public.is_admin());

create policy "Only admins can update gallery items"
  on public.gallery for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete gallery items"
  on public.gallery for delete
  using (public.is_admin());

-- 4. Contact Messages Table (PII protected)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text not null default '',
  subject text not null check (subject in ('General Enquiry', 'Volunteer', 'Partnership', 'Donation', 'Media')),
  message text not null check (char_length(message) between 10 and 4000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

create policy "Anyone can submit a contact message"
  on public.messages for insert
  with check (is_read = false);

create policy "Only admins can read messages"
  on public.messages for select
  using (public.is_admin());

create policy "Only admins can mark messages read"
  on public.messages for update
  using (public.is_admin())
  with check (public.is_admin());

create policy "Only admins can delete messages"
  on public.messages for delete
  using (public.is_admin());

-- 5. Organization Settings Table
create table if not exists public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.settings enable row level security;

create policy "Public can read organization settings"
  on public.settings for select
  using (key = 'organization');

create policy "Only admins can manage settings"
  on public.settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- 6. Storage Bucket & Policies (gallery-images & blog-images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Public read access to media bucket"
  on storage.objects for select
  using (bucket_id = 'media');

create policy "Only admins can upload to media bucket"
  on storage.objects for insert
  with check (bucket_id = 'media' and public.is_admin());

create policy "Only admins can delete from media bucket"
  on storage.objects for delete
  using (bucket_id = 'media' and public.is_admin());
