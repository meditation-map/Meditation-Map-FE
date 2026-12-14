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
