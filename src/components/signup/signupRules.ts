/**
 * 가입 단계(프로필 · 관심사 · 지역 · 완료)에서 쓰는 순수 규칙.
 */
import type { MeditationPlace } from "@/services/meditation/types";

export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 12;
/** 시안 4/4 — 활동 지역은 최대 3곳, 첫 번째가 홈 추천 기준 */
export const MAX_REGIONS = 3;

const NICKNAME_CHARS = /^[가-힣a-zA-Z0-9]+$/;

/** 시안 2/4 — 한글·영문·숫자 2~12자. 통과하면 null */
export function nicknameError(raw: string): string | null {
  const v = raw.trim();
  if (!v) return "닉네임을 입력해 주세요.";
  if (!NICKNAME_CHARS.test(v)) return "한글, 영문, 숫자만 쓸 수 있어요.";
  if (v.length < NICKNAME_MIN) return `${NICKNAME_MIN}자 이상 입력해 주세요.`;
  if (v.length > NICKNAME_MAX) return `${NICKNAME_MAX}자까지 입력할 수 있어요.`;
  return null;
}

/** 기존 이름·이메일 앞부분에서 쓸 수 없는 글자를 빼고 12자로 자른 기본 닉네임 (2자 미만이면 빈 값) */
export function defaultNickname(source: string | null | undefined): string {
  const cleaned = (source ?? "").replace(/[^가-힣a-zA-Z0-9]/g, "").slice(0, NICKNAME_MAX);
  return cleaned.length >= NICKNAME_MIN ? cleaned : "";
}

/** 지역 고르기 — 이미 있으면 빼고, 없으면 최대 개수 안에서 뒤에 붙인다 */
export function toggleRegion(selected: string[], id: string, max = MAX_REGIONS): { selected: string[]; full: boolean } {
  if (selected.includes(id)) return { selected: selected.filter((v) => v !== id), full: false };
  if (selected.length >= max) return { selected, full: true };
  return { selected: [...selected, id], full: false };
}

/** 장소가 관심사 이름과 얼마나 맞는지 (테마·해시태그·이름에 들어 있으면 1점씩) */
function interestScore(place: MeditationPlace, interests: string[]): number {
  const haystack = [...place.themes, ...place.hashtags, place.name].join(" ").toLowerCase();
  return interests.filter((i) => i.trim() && haystack.includes(i.trim().toLowerCase())).length;
}

/**
 * 가입 완료 화면 추천 — 고른 지역의 공개 장소 중 관심사가 많이 맞는 순, 같으면 평점 순.
 * 고른 지역에 장소가 없으면 전체에서 같은 기준으로 고른다.
 */
export function recommendPlaces(
  places: MeditationPlace[],
  regionIds: string[],
  interests: string[],
  limit = 6
): MeditationPlace[] {
  const visible = places.filter((p) => !p.hidden);
  const inRegion = regionIds.length ? visible.filter((p) => regionIds.includes(p.regionId)) : [];
  const pool = inRegion.length ? inRegion : visible;
  const regionRank = (p: MeditationPlace) => {
    const i = regionIds.indexOf(p.regionId);
    return i === -1 ? regionIds.length : i;
  };
  return [...pool]
    .sort(
      (a, b) =>
        interestScore(b, interests) - interestScore(a, interests) ||
        regionRank(a) - regionRank(b) ||
        (b.rating ?? 0) - (a.rating ?? 0) ||
        (b.viewCount ?? 0) - (a.viewCount ?? 0)
    )
    .slice(0, limit);
}

/** 성을 뺀 이름 (한글 3·4자면 첫 글자를 뺀다: 김민수 → 민수) */
export function givenName(base: string): string {
  return /^[가-힣]{3,4}$/.test(base) ? base.slice(1) : base;
}

/** 시드가 같으면 같은 순서 — "다른 추천"을 누를 때마다 시드를 바꾼다 */
export function seededRandom(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 추천 닉네임 (시안 2/4) — DB 수식어(nickname_prefixes)를 받아온 이름 앞에 붙인다: "고요한" + "민수".
 * 수식어를 무작위로 섞어 count 개, 12자·글자 규칙을 지키는 것만. 수식어가 모자라면 이름+숫자로 채운다.
 */
export function suggestNicknames(rawName: string, prefixes: string[], random: () => number = Math.random, count = 3): string[] {
  const own = defaultNickname(rawName);
  const base = own || "여행자";
  const given = own ? givenName(base) : base; // 기본 이름 "여행자"는 성이 아니라 자르지 않는다
  const pool = [...new Set(prefixes.map((p) => p.trim()).filter(Boolean))];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const out: string[] = [];
  const push = (v: string) => {
    if (out.length < count && v !== base && !out.includes(v) && !nicknameError(v)) out.push(v);
  };
  for (const prefix of pool) push(`${prefix}${given}`);
  for (let tries = 0; out.length < count && tries < 10; tries++) {
    const digits = String(1000 + Math.floor(random() * 9000));
    push(`${base.slice(0, NICKNAME_MAX - 4)}${digits}`);
  }
  return out;
}
