-- 가입 2/4 닉네임 중복 확인. profiles 는 본인 행만 읽을 수 있어(RLS) 다른 회원 이름을 앱이 직접 볼 수 없다.
-- 이름만 받아 "쓸 수 있는지" true/false 만 돌려준다 (다른 회원 정보는 내보내지 않는다). 대소문자·앞뒤 공백 무시, 내 이름은 제외.
create or replace function public.is_nickname_available(nickname text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from public.profiles
    where lower(display_name) = lower(trim(nickname))
      and id is distinct from auth.uid()
  );
$$;

revoke all on function public.is_nickname_available(text) from public, anon;
grant execute on function public.is_nickname_available(text) to authenticated;

-- 관심사 분류 (가입 3/4 의 "요가 수련 / 명상 & 사운드 / 전통 & 치유" 묶음). 관리자가 정한다.
-- 비어 있으면 앱이 이름으로 짐작하고, 그래도 모르면 "기타" 묶음에 넣는다.
alter table public.interests add column if not exists category text check (char_length(category) <= 30);
