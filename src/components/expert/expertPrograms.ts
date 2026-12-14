/**
 * 전문가 상세의 「클래스·분야」칩 ↔ 프로그램 연결 규칙 (웹 MeditationExpertDetailPage 와 같은 규칙).
 */
import type { ExpertProgram, MeditationExpert } from "@/services/meditation/types";

/**
 * 칩 label 에 맞는 프로그램을 찾는다.
 * 1) linksClassTypes 에 label 이 명시된 프로그램
 * 2) 제목·설명에 label(또는 괄호·가운뎃점을 뺀 2자 이상 낱말)이 들어간 프로그램
 * 3) 그래도 없으면 진행 중인 첫 프로그램, 그것도 없으면 첫 프로그램
 */
export function findProgramForClassLabel(
  expert: Pick<MeditationExpert, "programs">,
  label: string
): ExpertProgram | undefined {
  const t = label.trim();
  if (!t) return undefined;

  const explicit = expert.programs.find((p) => p.linksClassTypes?.includes(t));
  if (explicit) return explicit;

  const simplified = t.replace(/\([^)]*\)/g, " ").replace(/[·]/g, " ");
  const words = simplified
    .split(/\s+/)
    .map((w) => w.replace(/[()]/g, "").trim())
    .filter((w) => w.length >= 2);

  const haystackFor = (p: ExpertProgram) => `${p.title} ${p.description}`.toLowerCase();

  const fuzzy = expert.programs.find((p) => {
    const hay = haystackFor(p);
    if (hay.includes(t.toLowerCase())) return true;
    return words.some((w) => hay.includes(w.toLowerCase()));
  });
  if (fuzzy) return fuzzy;

  return expert.programs.find((p) => p.status === "ongoing") ?? expert.programs[0];
}

/** 진행 중 / 종료 프로그램으로 나눈다 */
export function splitPrograms(programs: ExpertProgram[]): { ongoing: ExpertProgram[]; past: ExpertProgram[] } {
  return {
    ongoing: programs.filter((p) => p.status === "ongoing"),
    past: programs.filter((p) => p.status === "past"),
  };
}

/** 후기 시트 페이지 계산 (웹 ReviewsListSheet 와 같은 규칙) */
export function reviewPage<T>(
  reviews: T[],
  page: number,
  pageSize = 5
): { items: T[]; totalPages: number; page: number; subtitle: string } {
  const count = reviews.length;
  const totalPages = count === 0 ? 0 : Math.ceil(count / pageSize);
  const safePage = totalPages === 0 ? 1 : Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const subtitle =
    count === 0
      ? "등록된 후기가 없어요."
      : totalPages > 1
        ? `총 ${count}건 · ${pageSize}건씩 보기`
        : `총 ${count}건`;
  return { items: reviews.slice(start, start + pageSize), totalPages, page: safePage, subtitle };
}
