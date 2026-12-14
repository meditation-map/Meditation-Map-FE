/**
 * 웹 관리자용 네이버 지도 JS API (geocoder 포함) — meditation-map-fe naverMapLoader·naverGeocode 를 줄여 옮김.
 * 키: EXPO_PUBLIC_NAVER_MAP_CLIENT_ID. 네이버 클라우드 콘솔 Web 서비스 URL 에 관리자 주소(예: http://localhost:8081)가 등록돼 있어야 한다.
 */
export type NaverMaps = any;

const KEY = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID?.trim() ?? "";
let loading: Promise<NaverMaps | null> | null = null;
/** 네이버가 인증을 거절함(키 오류 또는 이 주소가 웹 서비스 URL 에 없음) */
let authFailed = false;
const authListeners = new Set<() => void>();
if (typeof window !== "undefined") {
  // 네이버 지도 JS 가 인증 실패 때 부르는 전역 함수
  (window as any).navermap_authFailure = () => {
    authFailed = true;
    authListeners.forEach((fn) => fn());
  };
}
export const naverAuthFailed = () => authFailed;
export function onNaverAuthFailure(fn: () => void) {
  authListeners.add(fn);
  return () => void authListeners.delete(fn);
}

const maps = (): NaverMaps | null => {
  const m = (window as any).naver?.maps;
  return m?.Map && typeof m?.Service?.geocode === "function" ? m : null;
};

export function loadNaverMaps(): Promise<NaverMaps | null> {
  if (!KEY || authFailed) return Promise.resolve(null);
  if (maps()) return Promise.resolve(maps());
  loading ??= new Promise((resolve) => {
    const cb = `__iroNaverMaps_${Date.now()}`;
    const timer = setTimeout(() => resolve(maps()), 20000);
    (window as any)[cb] = () => {
      // geocoder 서브모듈은 콜백 뒤에 붙을 수 있어 잠깐 기다린다
      const t0 = Date.now();
      const id = setInterval(() => {
        if (maps() || Date.now() - t0 > 5000) {
          clearInterval(id);
          clearTimeout(timer);
          resolve(maps());
        }
      }, 50);
      delete (window as any)[cb];
    };
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(KEY)}&submodules=geocoder&callback=${cb}`;
    s.onerror = () => {
      clearTimeout(timer);
      loading = null;
      resolve(null);
    };
    document.head.appendChild(s);
  });
  return loading;
}

export type GeocodeResult = { address: string; lat: number; lng: number; approximate: boolean };

function geocodeOnce(m: NaverMaps, query: string): Promise<GeocodeResult[]> {
  return new Promise((resolve) => {
    try {
      m.Service.geocode({ query }, (status: unknown, res: any) => {
        if (status !== m.Service.Status.OK) return resolve([]);
        const items: any[] = res?.v2?.addresses ?? [];
        resolve(
          items
            .map((it) => ({
              address: String(it.roadAddress || it.jibunAddress || "").trim(),
              lat: parseFloat(it.y),
              lng: parseFloat(it.x),
              approximate: false,
            }))
            .filter((r) => r.address && Number.isFinite(r.lat) && Number.isFinite(r.lng))
        );
      });
    } catch {
      resolve([]);
    }
  });
}

/** 주소 검색. 정확히 안 맞으면 뒤에서부터 단어를 줄여 대략 위치라도 찾는다 */
export async function searchAddress(query: string): Promise<GeocodeResult[]> {
  const m = await loadNaverMaps();
  if (!m && authFailed) throw new Error(`네이버 지도 인증에 실패했어요. 네이버 클라우드 콘솔 Maps 앱의 Web 서비스 URL 에 ${location.origin} 을 등록해 주세요.`);
  if (!m) throw new Error("네이버 지도를 불러오지 못했어요. 지도 키와 웹 서비스 URL 등록을 확인해 주세요.");
  const tokens = query.trim().split(/\s+/).filter(Boolean);
  for (let len = tokens.length; len >= 1; len--) {
    const found = await geocodeOnce(m, tokens.slice(0, len).join(" "));
    if (found.length) return found.map((r) => ({ ...r, approximate: len < tokens.length }));
  }
  return [];
}

export const hasNaverKey = KEY.length > 0;
