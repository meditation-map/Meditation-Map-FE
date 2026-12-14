# meditation-map-mobile

명상 웰니스 지도 앱 — React Native (Expo SDK 58 · expo-router · TypeScript).
웹(`meditation-map-fe`)의 사용자 화면(관리자 제외)을 옮겼고, 데이터는 Supabase 를 씁니다.

## 구성

| 경로 | 내용 |
|---|---|
| `src/app/` | 라우트 (expo-router). 파일 한 줄로 `src/screens/*` 를 내보냄 |
| `src/screens/` | 화면 본체 |
| `src/components/` | `ui/`(공통) · `meditation/` · `home/` · `region/` · `map/` · `place/` · `profile/` · `expert/` |
| `src/services/` | 웹과 같은 순수 함수 + Supabase 저장소(`repositories/catalogRepository.ts`, `profile/profileApi.ts`) |
| `src/stores/` | zustand (웹과 같은 필드명) |
| `supabase/` | 마이그레이션·시드·로컬 설정 |
| `scripts/` | Spring → Supabase 이관, RLS 점검 |

## 실행

네이버 지도가 네이티브 모듈이라 **Expo Go 로는 안 열립니다.** 개발 빌드가 필요합니다.

```bash
cp .env.example .env          # 값 채우기 → docs/SUPABASE.md
npm install
npx expo run:ios              # 처음 한 번: ios/ 생성 + 시뮬레이터 빌드 (Xcode 필요)
# 이후에는
npx expo start --dev-client
```

Android 는 Android Studio(SDK) 설치 후 `npx expo run:android`. 클라우드 빌드는 `npx eas-cli@latest build --profile development`.

`ios/`·`android/` 는 생성물이라 git 에 넣지 않습니다(설정은 `app.config.ts`).

## 검사

```bash
npm run typecheck
npx expo lint
npm test
```

## Supabase

연결 방법·로그인 공급자 설정·데이터 이관은 [docs/SUPABASE.md](docs/SUPABASE.md).
