-- 접근 권한을 ADMIN · DEVELOPER 둘로 나눈다 (예전 ADMIN·DEV·EMPLOYEE 대신).
--   MEMBER    — 일반 회원
--   ADMIN     — 운영: 명상지·전문가·관심사·배너·공지 등 콘텐츠 관리
--   DEVELOPER — 개발: ADMIN 이 하는 일 전부 + 회원 권한(role) 지정

-- 1) 예전 값 정리 — DEV 는 DEVELOPER, EMPLOYEE 는 ADMIN 으로
update public.profiles set role = 'DEVELOPER' where role = 'DEV';
update public.profiles set role = 'ADMIN' where role = 'EMPLOYEE';

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('MEMBER', 'ADMIN', 'DEVELOPER'));

-- 2) 직원 = ADMIN 또는 DEVELOPER. 기존 "staff writes …" 정책·관리자 콘솔이 모두 이 함수를 쓴다
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('ADMIN', 'DEVELOPER')
  );
$$;

create or replace function public.is_developer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'DEVELOPER'
  );
$$;

-- 3) role 은 DEVELOPER 만 바꾼다. 본인 role 은 못 바꾼다(실수로 마지막 개발자가 사라지지 않게).
--    로그인 사용자가 없는 서버 쪽(SQL 편집기·service role)은 첫 개발자 지정을 위해 허용한다.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    if not public.is_developer() then
      raise exception '권한은 개발자(DEVELOPER)만 바꿀 수 있어요.' using errcode = '42501';
    end if;
    if new.id = auth.uid() then
      raise exception '내 권한은 직접 바꿀 수 없어요. 다른 개발자에게 요청해 주세요.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- 4) 개발자는 다른 회원의 프로필 행을 수정할 수 있다 (실제로 바뀌는 건 위 가드가 허용한 role 뿐 아니라 행 전체이므로,
--    관리자 콘솔은 role 칸만 보낸다)
drop policy if exists "developer updates profiles" on public.profiles;
create policy "developer updates profiles" on public.profiles for update
  using (public.is_developer()) with check (public.is_developer());
