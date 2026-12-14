/**
 * 관심사 카드 덱의 넘김 판정 (웹 InterestSwipeDeck 과 같은 규칙).
 */

/** 이 거리(pt) 이상 끌면 카드가 넘어간다. */
export const SWIPE_THRESHOLD = 70;

export type SwipeOutcome = "prev" | "next" | "tap" | "cancel";

/**
 * 손을 뗐을 때 무엇을 할지.
 * - 거의 안 움직였으면 tap(설명 펼치기), 조금 움직였으면 cancel(제자리)
 * - 오른쪽으로 밀면 이전, 왼쪽으로 밀면 다음. 갈 곳이 없으면 cancel
 */
export function decideSwipe(delta: number, moved: boolean, hasPrev: boolean, hasNext: boolean): SwipeOutcome {
  if (Math.abs(delta) < SWIPE_THRESHOLD) return moved ? "cancel" : "tap";
  const direction = delta > 0 ? "prev" : "next";
  if ((direction === "prev" && !hasPrev) || (direction === "next" && !hasNext)) return "cancel";
  return direction;
}

/** 갈 수 없는 방향은 저항이 있는 것처럼 조금만 따라온다 */
export function resistedDrag(delta: number, hasPrev: boolean, hasNext: boolean): number {
  const blocked = (delta > 0 && !hasPrev) || (delta < 0 && !hasNext);
  return blocked ? delta * 0.25 : delta;
}

/**
 * 하트를 눌렀을 때 — 선택 토글, 새로 고르면 다음 장으로 (마지막 장이면 머문다).
 */
export function toggleLike(selected: string[], name: string, hasNext: boolean): { selected: string[]; advance: boolean } {
  const isLiked = selected.includes(name);
  return {
    selected: isLiked ? selected.filter((n) => n !== name) : [...selected, name],
    advance: !isLiked && hasNext,
  };
}

/** 사진이 없는 카드의 배경색 쌍. 이름으로 정해지므로 다시 열어도 같은 색이다. */
const GRADIENTS: [string, string][] = [
  ["#5c7f52", "#2c4527"],
  ["#6a5a94", "#34275c"],
  ["#a3776a", "#5b3a31"],
  ["#4f7a86", "#24424c"],
  ["#9c8452", "#574526"],
  ["#7d5f78", "#3f2b3d"],
];

export function gradientFor(seed: string): [string, string] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}
