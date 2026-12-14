/**
 * 지역 화면·전문가 목록에서 쓰는 순수 계산 (웹 MeditationRegionPage·MeditationExpertsListPage 의 useMemo 본문).
 */
import type { MeditationExpert, MeditationPlace, Region } from "@/services/meditation/types";

export const ALL_REGION_ID = "all";

/** 지역 id 로 장소를 고른다. "all" 이면 전체 */
export function placesInRegion(places: MeditationPlace[], regionId: string | undefined): MeditationPlace[] {
  if (!regionId) return [];
  if (regionId === ALL_REGION_ID) return [...places];
  return places.filter((p) => p.regionId === regionId);
}

/** 활동 지역에 regionId 가 들어 있는 전문가. "all" 이면 전체 */
export function expertsInRegion(experts: MeditationExpert[], regionId: string | undefined): MeditationExpert[] {
  if (!regionId) return [];
  if (regionId === ALL_REGION_ID) return [...experts];
  return experts.filter((e) => e.regionIds.includes(regionId));
}

/** 무한 스크롤: 지금 페이지까지 보일 항목과 더 있는지 */
export function visibleSlice<T>(items: T[], page: number, pageSize: number): { visible: T[]; hasMore: boolean } {
  const visible = items.slice(0, Math.max(1, page) * pageSize);
  return { visible, hasMore: visible.length < items.length };
}

const ALL_REGION: Region = { id: ALL_REGION_ID, name: "전체", slug: "all" };

export type RegionLookup =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "found"; region: Region };

/**
 * 라우트의 regionId 를 카탈로그 지역 목록에서 찾는다.
 * 카탈로그가 아직 안 왔으면 "loading" — 바로 "찾지 못했어요" 를 띄우지 않기 위함.
 */
export function lookupRegion(regions: Region[], regionId: string | undefined, catalogReady: boolean): RegionLookup {
  if (!regionId) return { status: "missing" };
  if (regionId === ALL_REGION_ID) return { status: "found", region: ALL_REGION };
  const region = regions.find((r) => r.id === regionId);
  if (region) return { status: "found", region };
  return catalogReady ? { status: "missing" } : { status: "loading" };
}
