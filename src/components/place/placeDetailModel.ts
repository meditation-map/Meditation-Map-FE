/**
 * 장소 상세·프로그램 모달·후기 시트가 쓰는 순수 계산 (웹 MeditationDetailPage·PlaceProgramsModal·ReviewsListSheet 의 규칙).
 */
import type { MeditationPlace, PlaceProgram, PlaceProgramReview } from "@/services/meditation/types";

export type ProgramTab = "ongoing" | "past";

export function venueLabel(place: Pick<MeditationPlace, "venueKind">): "명상센터" | "명상지" {
  return place.venueKind === "명상센터" ? "명상센터" : "명상지";
}

export function splitPrograms(programs: PlaceProgram[] | undefined): { ongoing: PlaceProgram[]; past: PlaceProgram[] } {
  const all = programs ?? [];
  return {
    ongoing: all.filter((p) => p.status === "ongoing"),
    past: all.filter((p) => p.status === "past"),
  };
}

/** "진행 중 2 · 지난 3" — 없는 쪽은 빼고, 둘 다 없으면 빈 문자열 */
export function programCountSubline(programs: PlaceProgram[] | undefined): string {
  const { ongoing, past } = splitPrograms(programs);
  const parts: string[] = [];
  if (ongoing.length > 0) parts.push(`진행 중 ${ongoing.length}`);
  if (past.length > 0) parts.push(`지난 ${past.length}`);
  return parts.join(" · ");
}

/** detailSections 중 제목에 "유의사항"이 들어간 첫 섹션 */
export function findNoticeSection(place: Pick<MeditationPlace, "detailSections">) {
  return place.detailSections?.find((s) => s.title.toLowerCase().includes("유의사항"));
}

/**
 * 모달을 열 때 처음 보여줄 탭·프로그램.
 * 지정한 프로그램이 있으면 그것, 없으면 진행 중 첫 번째, 그다음 지난 첫 번째.
 */
export function initialProgramSelection(
  programs: PlaceProgram[],
  initialProgramId?: string
): { tab: ProgramTab; selectedId: string | null } {
  const { ongoing, past } = splitPrograms(programs);
  const wanted = initialProgramId ? programs.find((p) => p.id === initialProgramId) : undefined;
  if (wanted) return { tab: wanted.status === "ongoing" ? "ongoing" : "past", selectedId: wanted.id };
  if (ongoing[0]) return { tab: "ongoing", selectedId: ongoing[0].id };
  if (past[0]) return { tab: "past", selectedId: past[0].id };
  return { tab: "ongoing", selectedId: null };
}

/** 프로그램 사진: 대표 사진 다음 추가 사진, 중복·빈 값 제거 */
export function programGalleryUrls(program: Pick<PlaceProgram, "imageUrl" | "imageUrls"> | null | undefined): string[] {
  if (!program) return [];
  const all = [program.imageUrl, ...(program.imageUrls ?? [])].map((u) => u?.trim()).filter((u): u is string => !!u);
  return Array.from(new Set(all));
}

/** 프로그램 제목 앞 머리말 — 행사/프로그램 */
export function programTitlePrefix(program: Pick<PlaceProgram, "kind">): string {
  if (program.kind === "event") return "행사 · ";
  if (program.kind === "program") return "프로그램 · ";
  return "";
}

/** 후기 미리보기: 앞 2건 + 남은 건수 */
export function reviewPreview(reviews: PlaceProgramReview[], limit = 2): { shown: PlaceProgramReview[]; more: number } {
  return { shown: reviews.slice(0, limit), more: Math.max(0, reviews.length - limit) };
}

export const REVIEWS_PAGE_SIZE = 5;

/** 후기 전체 시트의 페이지 계산 — 범위를 벗어난 page 는 끝 페이지로 맞춘다 */
export function paginateReviews<T>(reviews: T[], page: number, pageSize = REVIEWS_PAGE_SIZE) {
  const count = reviews.length;
  const totalPages = count === 0 ? 0 : Math.ceil(count / pageSize);
  const safePage = totalPages === 0 ? 1 : Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return { count, totalPages, page: safePage, items: count === 0 ? [] : reviews.slice(start, start + pageSize), start };
}

export function reviewsSubtitle(count: number, totalPages: number, pageSize = REVIEWS_PAGE_SIZE): string {
  if (count === 0) return "등록된 후기가 없어요.";
  return totalPages > 1 ? `총 ${count}건 · ${pageSize}건씩 보기` : `총 ${count}건`;
}

/** 지도에 표시할 좌표 — 관리자가 보정한 저장 좌표가 있을 때만 (근사 좌표는 상세 위치로 쓰기엔 부정확) */
export function exactPlaceCoord(place: Pick<MeditationPlace, "lat" | "lng">): { latitude: number; longitude: number } | null {
  if (Number.isFinite(place.lat) && Number.isFinite(place.lng)) {
    return { latitude: place.lat as number, longitude: place.lng as number };
  }
  return null;
}

/** 네이버 지도 길찾기·검색 링크 (웹 "안내" 버튼과 같은 URL) */
export function naverMapSearchUrl(address: string): string {
  return `https://map.naver.com/v5/search/${encodeURIComponent(address)}`;
}
