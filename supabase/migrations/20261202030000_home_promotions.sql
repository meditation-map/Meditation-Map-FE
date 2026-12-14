-- 메인 화면 (stitch_healingmedit_yoga_ux_design 3)
-- 1) 배너·광고 모달: 관리자가 등록·활성화할 때만 앱에 뜬다.
--    kind = 'banner' (상단 배너 캐러셀) | 'popup' (광고 모달). mode = 'all' | 'yoga' | 'meditation'.
--    link_url 은 앱 경로("/place/<id>", "/map") 또는 https 주소.
-- 2) place_summaries 에 discipline(요가/명상) 칸 추가 — places.data.discipline = "yoga" | "meditation".
--    비어 있으면 앱이 테마·이름으로 짐작한다.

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

create or replace view public.place_summaries with (security_invoker = true) as
select
  p.id,
  p.region_id as "regionId",
  coalesce(p.data ->> 'name', '') as name,
  coalesce(p.data ->> 'shortDescription', '') as "shortDescription",
  left(coalesce(p.data ->> 'description', ''), 1200) as description,
  coalesce(p.data ->> 'address', '') as address,
  case when jsonb_typeof(p.data -> 'lat') = 'number' then (p.data ->> 'lat')::float8 end as lat,
  case when jsonb_typeof(p.data -> 'lng') = 'number' then (p.data ->> 'lng')::float8 end as lng,
  coalesce(p.data ->> 'thumbnailUrl', '') as "thumbnailUrl",
  public.jsonb_text_array(p.data -> 'hashtags') as hashtags,
  public.jsonb_text_array(p.data -> 'themes') as themes,
  coalesce(p.data -> 'hasTempleStay' = 'true'::jsonb, false) as "hasTempleStay",
  coalesce(p.data ->> 'duration', '') as duration,
  coalesce(p.data ->> 'admissionFee', '') as "admissionFee",
  coalesce(p.data ->> 'venueKind', '') as "venueKind",
  jsonb_build_object('name', coalesce(p.data #>> '{organization,name}', '')) as organization,
  case when jsonb_typeof(p.data -> 'viewCount') = 'number' then (p.data ->> 'viewCount')::numeric::bigint else 0 end as "viewCount",
  case when jsonb_typeof(p.data -> 'rating') = 'number' then (p.data ->> 'rating')::numeric(3, 2) else 0 end as rating,
  case when jsonb_typeof(p.data -> 'reviewCount') = 'number' then (p.data ->> 'reviewCount')::numeric::bigint else 0 end as "reviewCount",
  coalesce(p.data ->> 'externalLink', '') as "externalLink",
  coalesce(p.data ->> 'discipline', '') as discipline
from public.places p
where not public.is_hidden(p.data);
