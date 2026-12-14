-- 로컬 개발용 시드 (`supabase db reset` 때 적용). 운영 데이터는 scripts/import-from-spring.mjs 로 옮긴다.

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

insert into public.places (id, region_id, data) values
  ('seed-place-1', 'KR-11', '{
    "id": "seed-place-1", "regionId": "KR-11", "name": "도심 명상센터",
    "shortDescription": "점심시간 20분 **호흡 명상**", "description": "직장인을 위한 짧은 명상 프로그램.",
    "address": "서울 중구 세종대로 110", "lat": 37.5663, "lng": 126.9779,
    "thumbnailUrl": "https://images.unsplash.com/photo-1506126613408-eca07ce68773",
    "photos": [], "hashtags": ["호흡", "직장인"], "themes": ["마음챙김"], "hasTempleStay": false,
    "duration": "20분", "admissionFee": "1회 10,000원", "venueKind": "명상센터",
    "organization": {"name": "도심명상"}, "externalLink": "", "detailSections": [],
    "viewCount": 12, "rating": 4.5, "reviewCount": 3,
    "programs": [{"id": "p1", "title": "점심 호흡 명상", "kind": "program", "status": "ongoing",
      "imageUrl": "https://images.unsplash.com/photo-1506126613408-eca07ce68773", "bodyFromVenue": "매주 화·목 12:20",
      "reviews": [{"author": "김", "body": "짧지만 개운해요", "rating": 5}]}],
    "instructors": []
  }'::jsonb),
  ('seed-place-2', 'KR-47', '{
    "id": "seed-place-2", "regionId": "KR-47", "name": "산사 템플스테이",
    "shortDescription": "하룻밤 **산사 체험**", "description": "새벽 예불과 걷기 명상.",
    "address": "경북 경주시 불국로 385", "thumbnailUrl": "", "hashtags": ["템플스테이", "걷기"],
    "themes": ["사찰"], "hasTempleStay": true, "duration": "1박 2일", "venueKind": "명상지",
    "organization": {"name": "산사"}, "externalLink": "", "detailSections": [{"title": "오시는 길", "body": "주차 가능"}],
    "viewCount": 40
  }'::jsonb),
  ('seed-place-hidden', 'KR-11', '{
    "id": "seed-place-hidden", "regionId": "KR-11", "name": "숨김 장소", "hidden": "true",
    "shortDescription": "", "description": "", "address": "", "thumbnailUrl": "", "hashtags": [], "themes": [],
    "hasTempleStay": false, "duration": "", "organization": {"name": ""}, "externalLink": "", "detailSections": []
  }'::jsonb)
on conflict (id) do nothing;

insert into public.experts (id, data) values
  ('seed-expert-1', '{
    "id": "seed-expert-1", "name": "이명상", "avatarUrl": "", "specialties": ["마음챙김"], "regionIds": ["KR-11"],
    "intro": "10년차 명상 지도자", "degrees": [], "certificates": ["MBSR 지도자"], "careers": ["기업 출강"],
    "classTypes": ["마음챙김"], "hasCenter": false, "activityAreas": ["KR-11"],
    "programs": [{"id": "c1", "title": "8주 마음챙김", "status": "ongoing", "description": "주 1회", "linksClassTypes": ["마음챙김"]}],
    "reviews": [{"author": "박", "body": "친절해요", "rating": 5}]
  }'::jsonb)
on conflict (id) do nothing;

insert into public.notices (id, payload) values
  ('0001', '{"category": "공지", "title": "앱 출시 안내", "date": "2026-11-25", "summary": "모바일 앱이 나왔어요.",
    "details": {"paragraphs": ["힐링명상지도 앱을 이용해 주셔서 감사합니다."], "bullets": ["지도", "즐겨찾기"]}}'::jsonb)
on conflict (id) do nothing;

insert into public.interests (id, name, description, sort_order) values
  ('seed-int-1', '마음챙김', '지금 이 순간에 머물기', 1),
  ('seed-int-2', '수면', '깊은 잠을 위한 명상', 2),
  ('seed-int-3', '요가', '몸과 호흡', 3)
on conflict (id) do nothing;
