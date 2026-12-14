import { applyFilters } from "@/services/meditation/meditationService";
import type { Category, MeditationPlace } from "@/services/meditation/types";

/** 웹 찜 목록과 같은 카테고리 칩 */
export const FAVORITE_CATEGORIES: { label: string; value: Category }[] = [
  { label: "전체", value: "all" },
  { label: "템플스테이", value: "템플스테이" },
  { label: "명상센터", value: "명상센터" },
  { label: "프리랜서", value: "프리랜서(공간없음)" },
  { label: "힐링명상", value: "힐링명상" },
  { label: "기타", value: "기타" },
];

const byCategory = (places: MeditationPlace[], category: Category) =>
  applyFilters(places, { category, keyword: "", tags: [], sortBy: "recommend" });

/** 찜한 순서대로, 카탈로그에 없는(숨김·삭제) id 는 뺀다 */
export function resolveFavoritePlaces(favorites: string[], places: MeditationPlace[]): MeditationPlace[] {
  const byId = new Map(places.map((p) => [p.id, p]));
  return favorites.map((id) => byId.get(id)).filter((p): p is MeditationPlace => p != null);
}

export function filterFavorites(places: MeditationPlace[], category: Category): MeditationPlace[] {
  return byCategory(places, category);
}

/** 칩 옆 숫자 */
export function favoriteCategoryCounts(places: MeditationPlace[]): Map<Category, number> {
  return new Map(
    FAVORITE_CATEGORIES.map(({ value }) => [value, value === "all" ? places.length : byCategory(places, value).length])
  );
}

export function favoritesEmptyMessage(totalFavorites: number): string {
  return totalFavorites === 0
    ? "찜한 명상아이템이 없어요. 리스트에서 하트를 눌러 찜해보세요."
    : "이 카테고리에 찜한 장소가 아직 없어요.";
}
