-- 관심사 분류 (가입 3/4 의 "요가 수련 / 명상 & 사운드 / 전통 & 치유" 묶음). 관리자가 정한다.
-- 비어 있으면 앱이 이름으로 짐작하고, 그래도 모르면 "기타" 묶음에 넣는다.
alter table public.interests add column if not exists category text check (char_length(category) <= 30);
