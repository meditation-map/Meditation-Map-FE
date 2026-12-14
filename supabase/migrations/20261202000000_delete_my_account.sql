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
