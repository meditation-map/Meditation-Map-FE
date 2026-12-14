create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('banner', 'popup')),
  mode text not null default 'all' check (mode in ('all', 'yoga', 'meditation')),
  title text not null check (char_length(title) <= 80),
  highlight text check (char_length(highlight) <= 80),
  body text check (char_length(body) <= 300),
  badge text check (char_length(badge) <= 20),
  sub_badge text check (char_length(sub_badge) <= 20),
  image_url text,
  period_label text check (char_length(period_label) <= 40),
  cta_label text check (char_length(cta_label) <= 30),
  link_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.promotions enable row level security;

drop policy if exists "promotions visible" on public.promotions;
create policy "promotions visible" on public.promotions for select
  using (
    (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
    or public.is_staff()
  );

drop policy if exists "staff writes promotions" on public.promotions;
create policy "staff writes promotions" on public.promotions for all
  using (public.is_staff()) with check (public.is_staff());

grant select on public.promotions to anon, authenticated;
grant insert, update, delete on public.promotions to authenticated;
