-- 가입 2/4 추천 닉네임 수식어 (받아온 이름 앞에 붙인다: "고요한" + "민수" → "고요한민수").
-- 관리자가 Table Editor 에서 추가·끄기(active) 한다. 앱은 active 인 것 중에서 무작위로 고른다.
create table if not exists public.nickname_prefixes (
  id uuid primary key default gen_random_uuid(),
  word text not null unique check (char_length(word) between 1 and 6 and word ~ '^[가-힣a-zA-Z0-9]+$'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.nickname_prefixes enable row level security;

drop policy if exists "nickname prefixes readable" on public.nickname_prefixes;
create policy "nickname prefixes readable" on public.nickname_prefixes for select
  using (active or public.is_staff());

drop policy if exists "staff writes nickname prefixes" on public.nickname_prefixes;
create policy "staff writes nickname prefixes" on public.nickname_prefixes for all
  using (public.is_staff()) with check (public.is_staff());

grant select on public.nickname_prefixes to anon, authenticated;
grant insert, update, delete on public.nickname_prefixes to authenticated;

insert into public.nickname_prefixes (word) values
  ('고요한'), ('새벽빛'), ('숨쉬는'), ('물결'), ('달빛'), ('포근한'), ('햇살'), ('바람결'), ('잔잔한'),
  ('맑은'), ('느린'), ('푸른'), ('다정한'), ('숲속'), ('별빛'), ('온화한'), ('평온한'), ('산들')
on conflict (word) do nothing;
