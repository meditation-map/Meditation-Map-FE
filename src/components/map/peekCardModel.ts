import type { MeditationPlace } from "@/services/meditation/types";

/** 피크 카드 둘째 줄: "지역 · 첫 해시태그(없으면 명상지/명상센터)" — 웹 MapPlacePeekCard 와 동일 */
export function peekSubline(place: MeditationPlace, regionName: string | undefined): string {
  const venue = place.venueKind ?? "명상지";
  return [regionName, place.hashtags[0] ?? venue].filter(Boolean).join(" · ");
}

/** 별점·후기 줄. 둘 다 없으면 null (줄을 그리지 않음) */
export function peekRatingLine(place: Pick<MeditationPlace, "rating" | "reviewCount">): string | null {
  const hasRating = place.rating != null;
  const hasReviews = place.reviewCount != null && place.reviewCount > 0;
  if (!hasRating && !hasReviews) return null;
  const parts: string[] = [];
  if (hasRating) parts.push(`★ ${(place.rating as number).toFixed(1)}`);
  if (place.reviewCount != null) parts.push(`후기 ${place.reviewCount}`);
  return parts.join(" · ");
}

/** 선택된 장소 id 가 현재 목록에 없으면(필터 변경 등) 피크 카드를 닫는다 */
export function resolvePeekPlace(places: MeditationPlace[], peekId: string | null): MeditationPlace | undefined {
  if (!peekId) return undefined;
  return places.find((p) => p.id === peekId);
}
