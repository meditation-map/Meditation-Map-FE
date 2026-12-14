-- 예시 배너·광고 모달 (화면 확인용). 필요 없으면 Table Editor → promotions 에서 active 를 끄거나 지우면 된다.
-- image_url 을 비워 두면 배너는 모드 색 배경으로 나온다. 실제 사진 주소를 넣으면 사진 위에 문구가 올라간다.
insert into public.promotions (kind, mode, title, body, badge, sub_badge, link_url, sort_order) values
  ('banner', 'yoga', '1:1 체형 분석 & 아쉬탕가 클래스', '정확한 척추 정렬과 호흡을 통한 깊은 이완', '프리미엄 수련', '체험 특가', '/map', 1),
  ('banner', 'meditation', '주말 2박 3일 묵언 힐링 스테이', '자연 속 깊은 고요함으로 채우는 재충전 리트릿', '한정 좌석', '마감 D-3', '/map', 1);

insert into public.promotions (kind, mode, title, highlight, body, badge, period_label, cta_label, link_url, ends_at) values
  ('popup', 'all', '마음과 몸을 비우는 시간', '봄맞이 리트릿 & 클래스 30% 지원',
   '신규 회원 전원에게 드리는 웰니스 시작 쿠폰팩과 인기 요가·명상 스팟 우선 예약 혜택을 놓치지 마세요.',
   '봄맞이 특별 혜택', '이벤트 기간: ~ 5.31까지', '혜택 받고 둘러보기', '/map', now() + interval '14 days');
