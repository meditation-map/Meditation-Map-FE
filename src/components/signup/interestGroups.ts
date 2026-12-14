/**
 * 가입 3/4 관심사 묶음.
 * 관리자 관심사(interests) + 센터장·주인이 등록한 키워드(전문가 클래스 종류 · 장소 테마)를 합쳐,
 * 화면에 고정하지 않고 데이터로 만든다. 관리자 분류(category)가 우선, 없으면 이름으로 짐작, 그래도 모르면 "기타".
 */
import type { InterestDto } from "@/services/meditation/repositories/catalogRepository";
import type { MeditationExpert, MeditationPlace } from "@/services/meditation/types";

export type InterestGroupIcon = "yoga" | "meditation" | "tradition" | "other";
export type InterestGroup = { title: string; icon: InterestGroupIcon; items: string[] };

export const OTHER_GROUP = "기타";

/** 시안 순서 */
const KNOWN: { title: string; icon: InterestGroupIcon; match: RegExp }[] = [
  { title: "요가 수련", icon: "yoga", match: /요가|필라테스|스트레칭|체형/ },
  { title: "명상 & 사운드", icon: "meditation", match: /명상|호흡|싱잉|사운드|차크라|마음챙김|걷기|걸음|수면|만트라/ },
  { title: "전통 & 치유", icon: "tradition", match: /템플|사찰|다도|티테라피|아로마|향기|한방|전통|치유|힐링/ },
];

/** 이름으로 묶음 짐작 (관리자 분류가 없을 때) */
export function guessInterestGroup(name: string): string {
  return KNOWN.find((k) => k.match.test(name))?.title ?? OTHER_GROUP;
}

const MAX_KEYWORD = 20;
const clean = (v: string) => v.replace(/^#/, "").trim();

/** 센터장·주인이 등록한 키워드 — 공개 중인 전문가의 클래스 종류 + 공개 장소의 테마 */
export function ownerKeywords(experts: MeditationExpert[], places: MeditationPlace[]): string[] {
  const out: string[] = [];
  for (const e of experts) if (!e.hidden) out.push(...e.classTypes);
  for (const p of places) if (!p.hidden) out.push(...p.themes);
  return out.map(clean).filter((v) => v.length > 0 && v.length <= MAX_KEYWORD);
}

/**
 * 묶음 만들기. 같은 이름(대소문자·공백 무시)은 한 번만, 관리자 것이 먼저.
 * selected 에만 있는 값(관리자가 내렸거나 센터가 지운 키워드)도 사라지지 않게 넣는다.
 */
export function buildInterestGroups(admin: InterestDto[], owner: string[], selected: string[] = []): InterestGroup[] {
  const seen = new Set<string>();
  const byTitle = new Map<string, string[]>();
  const add = (name: string, title: string) => {
    const key = name.toLowerCase().replace(/\s+/g, "");
    if (!name || seen.has(key)) return;
    seen.add(key);
    byTitle.set(title, [...(byTitle.get(title) ?? []), name]);
  };
  for (const i of [...admin].sort((a, b) => a.sortOrder - b.sortOrder)) add(clean(i.name), i.category ?? guessInterestGroup(i.name));
  for (const k of owner) add(clean(k), guessInterestGroup(k));
  for (const s of selected) add(clean(s), guessInterestGroup(s));

  const order = (t: string) => {
    const i = KNOWN.findIndex((k) => k.title === t);
    if (i !== -1) return i;
    return t === OTHER_GROUP ? Number.MAX_SAFE_INTEGER : KNOWN.length;
  };
  return [...byTitle.entries()]
    .sort((a, b) => order(a[0]) - order(b[0]))
    .map(([title, items]) => ({ title, icon: KNOWN.find((k) => k.title === title)?.icon ?? "other", items }));
}
