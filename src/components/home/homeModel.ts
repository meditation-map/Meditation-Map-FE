/**
 * 메인 화면 규칙 (stitch_healingmedit_yoga_ux_design 3) — 화면과 떨어진 순수 함수.
 * 요가 / 명상 모드에 따라 장소·테마·프로그램을 고른다. 데이터에 고정된 문구는 두지 않는다.
 */
import type { MeditationPlace, PlaceProgram } from "@/services/meditation/types";

export type HomeMode = "yoga" | "meditation";

const YOGA = /요가|yoga|필라테스|아쉬탕가|빈야사|하타|마이솔/i;

/** 관리자가 data.discipline 을 정했으면 그 값, 아니면 이름·테마·해시태그에 요가 말이 있으면 요가 */
export function placeDiscipline(place: Pick<MeditationPlace, "discipline" | "name" | "themes" | "hashtags">): HomeMode {
  if (place.discipline) return place.discipline;
  const text = [place.name, ...place.themes, ...place.hashtags].join(" ");
  return YOGA.test(text) ? "yoga" : "meditation";
}

export function placesForMode<T extends Pick<MeditationPlace, "discipline" | "name" | "themes" | "hashtags" | "hidden">>(
  places: T[],
  mode: HomeMode
): T[] {
  return places.filter((p) => !p.hidden && placeDiscipline(p) === mode);
}

/** 이 모드 장소들에 많이 붙은 테마 순 (중복·빈 값 제외) */
export function topThemes(places: Pick<MeditationPlace, "themes">[], limit = 10): string[] {
  const count = new Map<string, number>();
  for (const p of places) {
    for (const raw of new Set(p.themes.map((t) => t.replace(/^#/, "").trim()).filter(Boolean))) {
      count.set(raw, (count.get(raw) ?? 0) + 1);
    }
  }
  return [...count.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "ko"))
    .slice(0, limit)
    .map(([t]) => t);
}

export function hasTheme(place: Pick<MeditationPlace, "themes" | "hashtags">, theme: string | null): boolean {
  if (!theme) return true;
  return [...place.themes, ...place.hashtags].some((t) => t.replace(/^#/, "").trim() === theme);
}

/** 두 좌표 사이 거리(km) */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const NEARBY_KM = 5;

export function countNearby(places: Pick<MeditationPlace, "lat" | "lng">[], me: { lat: number; lng: number }, km = NEARBY_KM): number {
  return places.filter((p) => p.lat != null && p.lng != null && distanceKm(me, { lat: p.lat, lng: p.lng }) <= km).length;
}

/** 메인 "추천 클래스 & 프로그램" 한 줄 */
export type ProgramHighlight = {
  placeId: string;
  placeName: string;
  regionId: string;
  address: string;
  program: PlaceProgram;
};

/** 진행 중이고 숨기지 않은 프로그램, 사진 있는 것 먼저, 가격 있는 것 먼저 */
export function pickProgramHighlights(items: ProgramHighlight[], limit = 6): ProgramHighlight[] {
  return items
    .filter((i) => i.program.status !== "past" && !i.program.hidden)
    .sort(
      (a, b) =>
        Number(!!b.program.imageUrl) - Number(!!a.program.imageUrl) ||
        Number(b.program.price != null) - Number(a.program.price != null)
    )
    .slice(0, limit);
}

/** 마크다운 소개에서 첫 문단만 평문으로 */
export function plainSummary(markdown: string, max = 90): string {
  const text = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~-]/g, "")
    .split(/\n\s*\n/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .find(Boolean) ?? "";
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function formatWon(price: number): string {
  return price.toLocaleString("ko-KR");
}

/** 주소에서 "서울 마포구" 정도만 */
export function shortAddress(address: string, words = 3): string {
  return address.split(/\s+/).filter(Boolean).slice(0, words).join(" ");
}
