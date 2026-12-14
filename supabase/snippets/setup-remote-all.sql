-- 원격 Supabase 첫 설정 한 번에 (SQL Editor 에 통째로 붙여 실행). 빈 프로젝트 기준.
-- = migrations/20261125000000_init.sql + reference-data.sql + 기존 가입자 프로필 채우기 + migrations/20261202000000_delete_my_account.sql

-- meditation-map 초기 스키마 (Spring BE + RDS(MySQL) → Supabase 이전용)
--
-- 원칙
--  * places·experts·notices 는 Spring 과 같이 JSON 한 칸(data/payload)에 DTO 를 통째로 둔다.
--    그래야 웹·앱이 기대하는 응답 shape 이 이전 전후로 같다.
--  * 목록은 뷰(place_summaries·expert_summaries·notice_summaries)로 필요한 경로만 투영한다.
--    Spring 의 *SummaryJdbcRepository 와 같은 키를 내고, 무거운 배열(programs 등)은 빈 배열로 둔다.
--  * 숨김 판정은 Spring 과 같다: hidden 이 boolean true·문자열 "true"·숫자 1 이면 숨김, 키가 없으면 노출.
--  * 쓰기는 직원(profiles.role ∈ ADMIN·DEV·EMPLOYEE)만. 회원은 자기 프로필·즐겨찾기·전문가 프로필(RPC)만.

-- ───────────────────────── 공통 함수 ─────────────────────────

create or replace function public.is_hidden(doc jsonb)
returns boolean
language sql
immutable
as $$
  select coalesce(doc ->> 'hidden', 'false') in ('true', '1');
$$;

create or replace function public.jsonb_text_array(doc jsonb)
returns jsonb
language sql
immutable
as $$
  select case when jsonb_typeof(doc) = 'array' then doc else '[]'::jsonb end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ───────────────────────── 회원 ─────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text check (char_length(display_name) <= 80),
  region_ids jsonb not null default '[]'::jsonb,
  interests jsonb not null default '[]'::jsonb,
  profile_image_url text,
  role text not null default 'MEMBER',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('ADMIN', 'DEV', 'EMPLOYEE')
  );
$$;

-- 회원 가입 시 프로필 행을 만든다. 소셜 로그인 사진을 기본 프로필 이미지로 쓴다.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, profile_image_url)
  values (
    new.id,
    new.email,
    nullif(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', ''), ''),
    nullif(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', ''), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── 카탈로그 ─────────────────────────

create table public.regions (
  id text primary key,
  name text not null,
  slug text not null,
  sort_order int not null default 0
);

create table public.places (
  id text primary key,
  region_id text not null references public.regions (id),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index places_region_id_idx on public.places (region_id);
create trigger places_updated_at before update on public.places
  for each row execute function public.set_updated_at();

create table public.experts (
  id text primary key,
  owner_id uuid unique references auth.users (id) on delete set null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index experts_region_ids_idx on public.experts using gin ((data -> 'regionIds'));
create trigger experts_updated_at before update on public.experts
  for each row execute function public.set_updated_at();

-- 센터 인증 정보 (비공개 — 본인·직원만)
create table public.expert_verifications (
  expert_id text primary key references public.experts (id) on delete cascade,
  business_registration_number text,
  business_opening_date date,
  verification_status text not null default 'PENDING',
  updated_at timestamptz not null default now()
);

create table public.notices (
  id text primary key,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table public.interests (
  id text primary key default gen_random_uuid()::text,
  name text not null unique check (char_length(name) <= 60),
  description text check (char_length(description) <= 300),
  image_url text,
  sort_order int not null default 0,
  active boolean not null default true
);

create table public.favorite_places (
  user_id uuid not null references auth.users (id) on delete cascade,
  place_id text not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  subject text not null check (char_length(subject) <= 500),
  body text not null,
  created_at timestamptz not null default now()
);

-- ───────────────────────── 목록 뷰 (Spring 목록 응답과 같은 키) ─────────────────────────

create view public.place_summaries with (security_invoker = true) as
select
  p.id,
  p.region_id as "regionId",
  coalesce(p.data ->> 'name', '') as name,
  coalesce(p.data ->> 'shortDescription', '') as "shortDescription",
  left(coalesce(p.data ->> 'description', ''), 1200) as description,
  coalesce(p.data ->> 'address', '') as address,
  -- 좌표는 숫자일 때만. 0 으로 채우면 앱이 "좌표 있음"으로 보고 엉뚱한 곳에 마커를 찍는다.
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
  -- 숫자가 아닌 값이 섞여 있어도 뷰 전체가 깨지지 않게 타입을 먼저 본다
  case when jsonb_typeof(p.data -> 'viewCount') = 'number' then (p.data ->> 'viewCount')::numeric::bigint else 0 end as "viewCount",
  case when jsonb_typeof(p.data -> 'rating') = 'number' then (p.data ->> 'rating')::numeric(3, 2) else 0 end as rating,
  case when jsonb_typeof(p.data -> 'reviewCount') = 'number' then (p.data ->> 'reviewCount')::numeric::bigint else 0 end as "reviewCount",
  coalesce(p.data ->> 'externalLink', '') as "externalLink"
from public.places p
where not public.is_hidden(p.data);

create view public.expert_summaries with (security_invoker = true) as
select
  e.id,
  coalesce(e.data ->> 'name', '') as name,
  coalesce(e.data ->> 'avatarUrl', '') as "avatarUrl",
  left(coalesce(e.data ->> 'intro', ''), 500) as intro,
  public.jsonb_text_array(e.data -> 'specialties') as specialties,
  public.jsonb_text_array(e.data -> 'regionIds') as "regionIds",
  coalesce(e.data -> 'hasCenter' = 'true'::jsonb, false) as "hasCenter",
  nullif(e.data ->> 'centerSummary', '') as "centerSummary",
  nullif(e.data ->> 'centerPlaceId', '') as "centerPlaceId",
  public.jsonb_text_array(e.data -> 'classTypes') as "classTypes",
  public.jsonb_text_array(e.data -> 'activityAreas') as "activityAreas"
from public.experts e
where not public.is_hidden(e.data);

create view public.notice_summaries with (security_invoker = true) as
select
  n.id,
  coalesce(n.payload ->> 'category', '') as category,
  coalesce(n.payload ->> 'title', '') as title,
  coalesce(n.payload ->> 'date', '') as date,
  coalesce(n.payload ->> 'summary', '') as summary
from public.notices n;

-- ───────────────────────── RLS ─────────────────────────

alter table public.profiles enable row level security;
alter table public.regions enable row level security;
alter table public.places enable row level security;
alter table public.experts enable row level security;
alter table public.expert_verifications enable row level security;
alter table public.notices enable row level security;
alter table public.interests enable row level security;
alter table public.favorite_places enable row level security;
alter table public.inquiries enable row level security;

-- 공개 읽기: 숨김 아닌 것만. 직원은 전부.
create policy "regions readable" on public.regions for select using (true);
create policy "places readable" on public.places for select
  using (not public.is_hidden(data) or public.is_staff());
create policy "experts readable" on public.experts for select
  using (not public.is_hidden(data) or owner_id = auth.uid() or public.is_staff());
create policy "notices readable" on public.notices for select using (true);
create policy "interests readable" on public.interests for select
  using (active or public.is_staff());

-- 직원 쓰기 (관리자 화면 이전용)
create policy "staff writes regions" on public.regions for all
  using (public.is_staff()) with check (public.is_staff());
create policy "staff writes places" on public.places for all
  using (public.is_staff()) with check (public.is_staff());
create policy "staff writes experts" on public.experts for all
  using (public.is_staff()) with check (public.is_staff());
create policy "staff writes notices" on public.notices for all
  using (public.is_staff()) with check (public.is_staff());
create policy "staff writes interests" on public.interests for all
  using (public.is_staff()) with check (public.is_staff());

-- 프로필: 본인만. role 은 본인이 못 바꾼다(아래 트리거).
create policy "own profile read" on public.profiles for select
  using (id = auth.uid() or public.is_staff());
create policy "own profile update" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

create or replace function public.guard_profile_role()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and not public.is_staff() then
    raise exception '권한을 바꿀 수 없습니다.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- 즐겨찾기: 본인 것만
create policy "own favorites" on public.favorite_places for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 문의: 누구나 접수, 남의 user_id 로는 못 넣음. 조회는 직원만.
create policy "anyone can inquire" on public.inquiries for insert
  with check (user_id is null or user_id = auth.uid());
create policy "staff reads inquiries" on public.inquiries for select
  using (public.is_staff());

-- 센터 인증: 본인·직원
create policy "own verification" on public.expert_verifications for select
  using (
    public.is_staff()
    or exists (select 1 from public.experts e where e.id = expert_id and e.owner_id = auth.uid())
  );

-- ───────────────────────── RPC ─────────────────────────

-- 즐겨찾기 일괄 교체 (Spring PUT /me/favorites 와 같은 의미). 없는 장소 id 는 버린다.
create or replace function public.replace_my_favorites(place_ids text[])
returns text[]
language plpgsql
security invoker
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception '로그인이 필요합니다.' using errcode = '42501';
  end if;
  delete from public.favorite_places where user_id = uid;
  insert into public.favorite_places (user_id, place_id)
  select uid, pid
  from (select distinct unnest(place_ids) as pid) ids
  where exists (select 1 from public.places p where p.id = ids.pid)
  on conflict do nothing;
  return array(select place_id from public.favorite_places where user_id = uid order by created_at);
end;
$$;

-- 전문가 프로필 등록·수정 (Spring MemberProfileApplicationService.upsertExpert 와 같은 규칙)
--  * 기존 data 를 보존하고 회원이 고치는 키만 덮어쓴다 (programs·reviews 등 관리자 입력 보존)
--  * classTypes → specialties, regionIds → activityAreas 로 복제
--  * 센터가 없으면 centerSummary·centerAddress·centerPlaceId 제거
--  * avatarUrl 은 회원 프로필 이미지가 있을 때만 덮어쓰고, 없으면 기존 값 유지
create or replace function public.upsert_my_expert_profile(draft jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  existing public.experts%rowtype;
  v_expert_id text;
  doc jsonb;
  avatar text;
  has_center boolean := coalesce((draft ->> 'hasCenter')::boolean, false);
begin
  if uid is null then
    raise exception '로그인이 필요합니다.' using errcode = '42501';
  end if;
  if coalesce(trim(draft ->> 'name'), '') = '' then
    raise exception '이름을 입력해 주세요.' using errcode = '22023';
  end if;

  select * into existing from public.experts where owner_id = uid;
  v_expert_id := coalesce(existing.id, uid::text);
  doc := coalesce(existing.data, '{}'::jsonb);

  select profile_image_url into avatar from public.profiles where id = uid;

  doc := doc
    || jsonb_build_object(
      'id', v_expert_id,
      'name', trim(draft ->> 'name'),
      'intro', trim(coalesce(draft ->> 'intro', '')),
      'degrees', public.jsonb_text_array(draft -> 'degrees'),
      'certificates', public.jsonb_text_array(draft -> 'certificates'),
      'careers', public.jsonb_text_array(draft -> 'careers'),
      'classTypes', public.jsonb_text_array(draft -> 'classTypes'),
      'specialties', public.jsonb_text_array(draft -> 'classTypes'),
      'regionIds', public.jsonb_text_array(draft -> 'regionIds'),
      'activityAreas', public.jsonb_text_array(draft -> 'regionIds'),
      'hasCenter', has_center,
      'hidden', coalesce((draft ->> 'hidden')::boolean, false)
    );

  if avatar is not null then
    doc := doc || jsonb_build_object('avatarUrl', avatar);
  elsif doc ->> 'avatarUrl' is null then
    doc := doc || jsonb_build_object('avatarUrl', '');
  end if;

  if has_center then
    doc := doc || jsonb_build_object(
      'centerSummary', trim(coalesce(draft ->> 'centerName', '')),
      'centerAddress', trim(coalesce(draft ->> 'centerAddress', ''))
    );
  else
    doc := doc - 'centerSummary' - 'centerAddress' - 'centerPlaceId';
  end if;

  if not doc ? 'programs' then doc := doc || '{"programs": []}'::jsonb; end if;
  if not doc ? 'reviews' then doc := doc || '{"reviews": []}'::jsonb; end if;

  insert into public.experts (id, owner_id, data)
  values (v_expert_id, uid, doc)
  on conflict (id) do update set data = excluded.data, owner_id = excluded.owner_id;

  if has_center and (
    coalesce(trim(draft ->> 'businessRegistrationNumber'), '') <> ''
    or coalesce(draft ->> 'businessOpeningDate', '') <> ''
  ) then
    insert into public.expert_verifications (expert_id, business_registration_number, business_opening_date, verification_status, updated_at)
    values (
      v_expert_id,
      nullif(trim(draft ->> 'businessRegistrationNumber'), ''),
      nullif(draft ->> 'businessOpeningDate', '')::date,
      'PENDING',
      now()
    )
    on conflict (expert_id) do update set
      business_registration_number = excluded.business_registration_number,
      business_opening_date = excluded.business_opening_date,
      verification_status = 'PENDING',
      updated_at = now();
  end if;

  return doc;
end;
$$;

-- 함수는 기본으로 PUBLIC 실행 권한이 붙는다. 회원 전용 RPC 는 PUBLIC·anon 에서 걷어 낸다.
revoke execute on function public.replace_my_favorites(text[]) from public, anon;
revoke execute on function public.upsert_my_expert_profile(jsonb) from public, anon;
grant execute on function public.replace_my_favorites(text[]) to authenticated;
grant execute on function public.upsert_my_expert_profile(jsonb) to authenticated;

-- ───────────────────────── Storage ─────────────────────────

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "avatar public read" on storage.objects for select
  using (bucket_id = 'avatars');
create policy "avatar own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar own update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatar own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ───────── 기준 데이터 (지역·관심사) ─────────
-- 운영용 기준 데이터: 지역·관심사만. 대시보드 SQL Editor 에 붙여 넣어 실행한다 (다시 실행해도 안전).
insert into public.regions (id, name, slug, sort_order) values
  ('KR-11', '서울', 'seoul', 1),
  ('KR-26', '부산', 'busan', 2),
  ('KR-27', '대구', 'daegu', 3),
  ('KR-28', '인천', 'incheon', 4),
  ('KR-29', '광주', 'gwangju', 5),
  ('KR-30', '대전', 'daejeon', 6),
  ('KR-31', '울산', 'ulsan', 7),
  ('KR-50', '세종', 'sejong', 8),
  ('KR-41', '경기', 'gyeonggi', 9),
  ('KR-42', '강원', 'gangwon', 10),
  ('KR-43', '충북', 'chungbuk', 11),
  ('KR-44', '충남', 'chungnam', 12),
  ('KR-45', '전북', 'jeonbuk', 13),
  ('KR-46', '전남', 'jeonnam', 14),
  ('KR-47', '경북', 'gyeongbuk', 15),
  ('KR-48', '경남', 'gyeongnam', 16),
  ('KR-49', '제주', 'jeju', 17)
on conflict (id) do nothing;

insert into public.interests (id, name, description, sort_order) values
  ('seed-int-1', '마음챙김', '지금 이 순간에 머물기', 1),
  ('seed-int-2', '수면', '깊은 잠을 위한 명상', 2),
  ('seed-int-3', '요가', '몸과 호흡', 3)
on conflict (id) do nothing;

-- ───────── 테이블보다 먼저 가입한 계정의 프로필 행 채우기 ─────────
insert into public.profiles (id, email) select id, email from auth.users on conflict (id) do nothing;

-- 회원 탈퇴 (완전 삭제). 앱 마이 탭 "회원 탈퇴" → rpc('delete_my_account').
-- auth.users 행을 지우면 profiles · favorite_places 는 on delete cascade 로 같이 지워진다.
-- 남는 것도 지운다: 내 전문가 프로필(owner_id 는 set null 이라 고아로 남음), 내 1:1 문의(이메일이 남음).
-- 프로필 사진(storage avatars/{uid}/…)은 앱이 이 함수를 부르기 전에 Storage API 로 지운다
-- (storage.objects 를 SQL 로 직접 지우는 것은 Supabase 가 막는다).

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  delete from public.experts where owner_id = uid;
  delete from public.inquiries where user_id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
