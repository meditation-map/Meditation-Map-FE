/**
 * Supabase 행 → 웹과 같은 DTO 로 바꾸는 순수 함수들.
 * 숨김 판정은 DB 뷰·RLS 가 먼저 하지만, 직원 세션이면 숨김 행도 내려오므로 여기서 한 번 더 거른다
 * (웹 placesRepository·expertsRepository 와 같은 이중 방어).
 */
import type { MeditationExpert, MeditationPlace } from "../types";
import { normalizePlacePrograms } from "../placeProgramStatus";

/** Spring·DB 와 같은 규칙: boolean true·문자열 "true"·숫자 1 이면 숨김 */
export function isHiddenValue(value: unknown): boolean {
  return value === true || value === "true" || value === 1 || value === "1";
}

const asArray = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const asString = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));
const asNumber = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;

export function mapPlaceDetail(row: { id: string; region_id: string; data: Record<string, unknown> }): MeditationPlace | null {
  const data = row.data ?? {};
  if (isHiddenValue(data.hidden)) return null;
  const place = {
    ...(data as unknown as MeditationPlace),
    id: row.id,
    regionId: row.region_id,
    name: asString(data.name),
    shortDescription: asString(data.shortDescription),
    description: asString(data.description),
    address: asString(data.address),
    thumbnailUrl: asString(data.thumbnailUrl),
    lat: asNumber(data.lat),
    lng: asNumber(data.lng),
    hashtags: asArray<string>(data.hashtags),
    themes: asArray<string>(data.themes),
    hasTempleStay: data.hasTempleStay === true,
    duration: asString(data.duration),
    organization: { name: asString((data.organization as { name?: unknown } | undefined)?.name) },
    externalLink: asString(data.externalLink),
    detailSections: asArray<MeditationPlace["detailSections"][number]>(data.detailSections),
    // 숨김 처리된 행사·프로그램은 공개 화면에서 제외
    programs: asArray<NonNullable<MeditationPlace["programs"]>[number]>(data.programs).filter(
      (p) => !isHiddenValue(p.hidden)
    ),
    instructors: asArray<NonNullable<MeditationPlace["instructors"]>[number]>(data.instructors),
  };
  return normalizePlacePrograms(place);
}

function asDiscipline(v: unknown): MeditationPlace["discipline"] {
  return v === "yoga" || v === "meditation" ? v : undefined;
}

/** place_summaries 뷰 행 (키가 이미 camelCase) */
export function mapPlaceSummary(row: Record<string, unknown>): MeditationPlace {
  return {
    id: asString(row.id),
    regionId: asString(row.regionId),
    name: asString(row.name),
    shortDescription: asString(row.shortDescription),
    description: asString(row.description),
    address: asString(row.address),
    lat: asNumber(row.lat),
    lng: asNumber(row.lng),
    thumbnailUrl: asString(row.thumbnailUrl),
    hashtags: asArray<string>(row.hashtags),
    themes: asArray<string>(row.themes),
    hasTempleStay: row.hasTempleStay === true,
    duration: asString(row.duration),
    admissionFee: asString(row.admissionFee),
    venueKind: (asString(row.venueKind) || undefined) as MeditationPlace["venueKind"],
    discipline: asDiscipline(row.discipline),
    organization: { name: asString((row.organization as { name?: unknown } | undefined)?.name) },
    viewCount: asNumber(Number(row.viewCount)) ?? 0,
    rating: asNumber(Number(row.rating)),
    reviewCount: asNumber(Number(row.reviewCount)) ?? 0,
    externalLink: asString(row.externalLink),
    programs: [],
    instructors: [],
    detailSections: [],
  };
}

export function mapExpertDetail(row: { id: string; data: Record<string, unknown> }): MeditationExpert | null {
  const data = row.data ?? {};
  if (isHiddenValue(data.hidden)) return null;
  return {
    ...(data as unknown as MeditationExpert),
    id: row.id,
    name: asString(data.name),
    avatarUrl: asString(data.avatarUrl),
    intro: asString(data.intro),
    specialties: asArray<string>(data.specialties),
    regionIds: asArray<string>(data.regionIds),
    degrees: asArray<string>(data.degrees),
    certificates: asArray<string>(data.certificates),
    careers: asArray<string>(data.careers),
    classTypes: asArray<string>(data.classTypes),
    activityAreas: asArray<string>(data.activityAreas),
    hasCenter: data.hasCenter === true,
    programs: asArray<MeditationExpert["programs"][number]>(data.programs),
    reviews: asArray<MeditationExpert["reviews"][number]>(data.reviews),
  };
}

/** expert_summaries 뷰 행 */
export function mapExpertSummary(row: Record<string, unknown>): MeditationExpert {
  return {
    id: asString(row.id),
    name: asString(row.name),
    avatarUrl: asString(row.avatarUrl),
    intro: asString(row.intro),
    specialties: asArray<string>(row.specialties),
    regionIds: asArray<string>(row.regionIds),
    hasCenter: row.hasCenter === true,
    centerSummary: (asString(row.centerSummary) || undefined) as string | undefined,
    centerPlaceId: (asString(row.centerPlaceId) || undefined) as string | undefined,
    classTypes: asArray<string>(row.classTypes),
    activityAreas: asArray<string>(row.activityAreas),
    degrees: [],
    certificates: [],
    careers: [],
    programs: [],
    reviews: [],
  };
}
