# Supabase 연결 가이드

앱은 `.env` 의 두 값만 있으면 Supabase 에 붙습니다. 값이 없으면 화면에 "서버(Supabase)가 아직 연결되지 않았어요" 안내가 뜨고, 앱은 죽지 않습니다.

## 1. 프로젝트 만들기

1. https://supabase.com/dashboard 에서 **New project** (Region: `Northeast Asia (Seoul)` 권장)
2. DB 비밀번호는 비밀번호 관리자에 저장해 두세요 (아래 `link` 때 필요)
3. 프로젝트 주소의 `https://<project-ref>.supabase.co` 에서 `<project-ref>` 를 메모

## 2. 스키마 올리기

```bash
cd meditation-map-mobile
npx supabase login                         # 브라우저로 로그인
npx supabase link --project-ref <project-ref>
npx supabase db push                       # supabase/migrations/*.sql 적용
```

`seed.sql`(샘플 장소 2개·숨김 장소 1개·전문가 1명)은 **로컬 전용**입니다. `db push` 는 시드를 넣지 않습니다.

## 3. 앱에 키 넣기

**Project Settings → API** 에서 `Project URL` 과 `anon`(= publishable) 키를 복사해 `meditation-map-mobile/.env` 에:

```
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon 키>
```

- anon 키는 공개돼도 되는 키입니다 — 실제 보호는 RLS(`supabase/migrations`)가 합니다
- **`service_role`(secret) 키는 절대 `.env` 에 넣지 마세요.** RLS 를 우회합니다. 데이터 이관 스크립트를 돌릴 때만 터미널 환경변수로 씁니다
- `.env` 를 바꾸면 `npx expo start --clear` 로 다시 띄워야 반영됩니다

## 4. 로그인 설정 (Authentication)

### 리다이렉트 URL
**Authentication → URL Configuration → Redirect URLs** 에 추가:

```
meditationmap://auth/callback
exp://**            # 개발 중(Expo dev client) 에만
```

### 카카오
1. https://developers.kakao.com → 앱 → **플랫폼 키**의 REST API 키, **보안**에서 Client Secret 발급
2. 카카오 로그인 → Redirect URI 에 `https://<project-ref>.supabase.co/auth/v1/callback`
3. 동의 항목: 닉네임·프로필 사진·카카오계정(이메일)
4. Supabase **Authentication → Sign In / Providers → Kakao** 켜고 REST API 키·Secret 입력

### 구글
1. Google Cloud Console → OAuth 클라이언트(웹 애플리케이션)
2. 승인된 리디렉션 URI: `https://<project-ref>.supabase.co/auth/v1/callback`
3. Supabase **Providers → Google** 에 Client ID·Secret 입력

### 네이버
Supabase 기본 공급자가 아니라 **커스텀 OAuth 공급자 `custom:naver`** 로 붙입니다 (무료 플랜은 커스텀 공급자 3개까지).
네이버 회원 정보 응답이 `response` 안에 감싸져 있어 `supabase/functions/naver-userinfo` 가 표준 형태로 펴 줍니다.

1. 함수 배포: `supabase functions deploy naver-userinfo --no-verify-jwt`
   → 주소 `https://<project-ref>.supabase.co/functions/v1/naver-userinfo`
2. Supabase **Authentication → Providers → New Provider → Manual configuration**
   - Identifier `custom:naver` · Client ID/Secret (네이버 개발자센터)
   - Authorization URL `https://nid.naver.com/oauth2.0/authorize`
   - Token URL `https://nid.naver.com/oauth2.0/token`
   - UserInfo URL: 1번 함수 주소
   - 화면의 Callback URL 을 복사해 둔다. 로그인 시 오류가 나면 PKCE 를 끄고 다시 시도
3. 네이버 개발자센터 → 애플리케이션 등록
   - 사용 API: 네이버 로그인 · 제공 정보: 이메일(필수), 별명·프로필 사진
   - 서비스 환경: **Mobile 웹**(또는 PC 웹) — Callback URL 에 2번 값. 앱은 인앱 브라우저로 로그인하므로 iOS/Android 환경 등록은 필요 없다
   - 검수 전에는 **멤버관리**에 등록한 네이버 아이디만 로그인된다

### 이메일 로그인
기본 켜짐. 운영에서는 **Confirm email** 을 켜 두면 가입 후 메일 확인을 거칩니다(앱이 "메일을 확인해 주세요"를 띄웁니다).
운영 메일 발송은 **Authentication → Emails → SMTP** 에 발송 서버를 넣어야 한도 없이 나갑니다.

### 회원 탈퇴 (완전 삭제)
마이 탭 "회원 탈퇴"는 `rpc('delete_my_account')` 를 부릅니다. SQL Editor 에서 `supabase/migrations/20261202000000_delete_my_account.sql` 을 한 번 실행해 두세요.
계정(auth.users)과 프로필·찜·전문가 프로필·1:1 문의가 지워지고, 프로필 사진은 앱이 Storage 에서 먼저 지웁니다.

### 직원(관리자) 지정
SQL Editor 에서:
```sql
update public.profiles set role = 'ADMIN' where email = '<관리자 이메일>';
```
직원은 숨김 항목까지 읽고 카탈로그를 쓸 수 있습니다(웹 관리자 화면 이전용). 회원은 자기 role 을 못 바꿉니다.

## 5. 기존 데이터 옮기기 (Spring → Supabase)

```bash
SPRING_API_BASE=https://api.healingmedit.kr \
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service_role 키> \
npm run import:spring              # 먼저 -- --dry-run 으로 건수만 확인 가능
```

- Spring 쪽은 GET 만 합니다. Supabase 쪽은 id 기준 upsert 라 여러 번 돌려도 됩니다
- 공개 API 로 옮기므로 **숨김 항목·회원·찜·문의·센터 인증 정보는 옮겨지지 않습니다.** 전부 옮기려면 RDS(MySQL)에서 덤프해 옮겨야 합니다 — places/experts/notices 의 `data`·`payload` JSON 은 그대로 `jsonb` 로 넣으면 됩니다
- 회원은 Supabase Auth 로 새로 가입하게 됩니다(비밀번호 해시 이관은 별도 작업). 전문가의 `owner_id` 는 회원 이전 후 연결합니다
- ⚠️ 2026-11-25 확인 시점에 `api.healingmedit.kr` 이 응답하지 않았습니다(CloudFront 배포가 DNS 에서 사라짐). API 를 다시 살리거나 RDS 덤프로 옮겨야 합니다

## 6. 연결 확인

```bash
npx expo start --clear     # dev client 로 열기 (아래 README "실행")
```
홈에 장소 카드가 보이면 연결된 것입니다.

## 로컬 Supabase (Docker)

```bash
npx supabase start            # 처음엔 이미지 내려받느라 몇 분 걸림
npx supabase db reset         # 마이그레이션 + seed.sql 다시 적용
npx supabase status           # API URL·anon 키 확인 → .env 에 넣으면 로컬 DB 로 붙음
SUPABASE_ANON_KEY=<anon> node scripts/verify-supabase-rls.mjs   # 권한 점검 16항목
npx supabase stop
```
iOS 시뮬레이터는 `http://127.0.0.1:54321` 로 붙고, 실기기는 Mac 의 LAN IP 로 바꿔야 합니다.

## 스키마 요약

| 테이블/뷰 | 내용 | 읽기 | 쓰기 |
|---|---|---|---|
| `places` / `place_summaries` | 장소 (`data` jsonb = 웹 DTO) / 목록 투영 | 숨김 제외 공개 | 직원 |
| `experts` / `expert_summaries` | 전문가 / 목록 투영 | 숨김 제외 공개, 본인 | 직원, 본인은 RPC `upsert_my_expert_profile` |
| `expert_verifications` | 사업자번호·개업일 | 본인·직원 | RPC |
| `regions`, `interests`, `notices` / `notice_summaries` | 지역·관심사·공지 | 공개 | 직원 |
| `profiles` | 회원 프로필 (가입 시 자동 생성) | 본인·직원 | 본인 (role 제외) |
| `favorite_places` | 찜 | 본인 | 본인, RPC `replace_my_favorites` |
| `inquiries` | 1:1 문의 | 직원 | 누구나 접수 |
| Storage `avatars` | 프로필 사진 `{uid}/...` | 공개 | 본인 폴더만 |

숨김 판정은 Spring 과 같습니다: `hidden` 이 `true`·`"true"`·`1` 이면 숨김, 키가 없으면 노출.
