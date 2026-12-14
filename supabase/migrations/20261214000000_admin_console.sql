-- 관리자 콘솔(웹 /admin) 이 Supabase 에 직접 쓰기 위한 권한.
-- 장소·전문가·공지·관심사·배너 쓰기는 init / home_promotions 의 "staff writes …" 정책이 이미 허용한다.

-- 1) 카탈로그 이미지 버킷 — 장소 사진·전문가 사진·관심사 카드·배너 이미지. 누구나 읽고, 직원만 올리고 지운다.
insert into storage.buckets (id, name, public)
values ('catalog', 'catalog', true)
on conflict (id) do nothing;

drop policy if exists "catalog public read" on storage.objects;
create policy "catalog public read" on storage.objects for select
  using (bucket_id = 'catalog');

drop policy if exists "catalog staff upload" on storage.objects;
create policy "catalog staff upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'catalog' and public.is_staff());

drop policy if exists "catalog staff update" on storage.objects;
create policy "catalog staff update" on storage.objects for update to authenticated
  using (bucket_id = 'catalog' and public.is_staff());

drop policy if exists "catalog staff delete" on storage.objects;
create policy "catalog staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'catalog' and public.is_staff());

-- 2) 센터 인증 정보(사업자등록번호·개업일) — 공개 data jsonb 가 아니라 비공개 테이블에 직원이 쓴다.
drop policy if exists "staff writes verifications" on public.expert_verifications;
create policy "staff writes verifications" on public.expert_verifications for all
  using (public.is_staff()) with check (public.is_staff());

-- 3) 첫 관리자 지정 — 지금 가드는 직원만 role 을 바꾸게 해서, 대시보드 SQL 편집기·테이블 편집기(로그인 사용자 없음)에서도
--    "권한을 바꿀 수 없습니다" 로 막힌다. 로그인 사용자가 없는 서버 쪽 접근(SQL 편집기·service role)은 허용한다.
--    앱·웹 사용자는 항상 로그인 상태(auth.uid() 있음)로 오고, 비로그인 요청은 RLS 가 profiles 수정을 막으므로 안전하다.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_staff() then
    raise exception '권한을 바꿀 수 없습니다.' using errcode = '42501';
  end if;
  return new;
end;
$$;
