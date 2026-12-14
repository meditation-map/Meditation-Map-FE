/**
 * 공지 목록 검색·페이지 나누기·본문 지연 로드 상태 (웹 NoticePage 와 같은 규칙).
 */
import type { NoticeDetails, NoticeSummary } from "@/services/meditation/repositories/catalogRepository";

export const NOTICE_PAGE_SIZE = 6;

/** 목록 행 + 펼칠 때 받아 오는 본문 */
export type NoticeListRow = NoticeSummary & {
  details?: NoticeDetails;
  detailLoading?: boolean;
};

/** 제목·요약·(받아 둔) 본문에서 대소문자 무시 검색 */
export function filterNotices(rows: NoticeListRow[], query: string): NoticeListRow[] {
  const lower = query.trim().toLowerCase();
  if (!lower) return rows;
  return rows.filter((notice) => {
    const detailBits = notice.details ? [...notice.details.paragraphs, ...(notice.details.bullets ?? [])] : [];
    const haystack = [notice.title, notice.summary, ...detailBits].join(" ").toLowerCase();
    return haystack.includes(lower);
  });
}

export function paginateNotices(
  rows: NoticeListRow[],
  page: number,
  pageSize = NOTICE_PAGE_SIZE
): { items: NoticeListRow[]; totalPages: number; page: number } {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  return { items: rows.slice((current - 1) * pageSize, current * pageSize), totalPages, page: current };
}

/** 본문을 받아야 하는지 — 이미 받았거나 받는 중이면 다시 부르지 않는다 */
export function shouldLoadDetail(row: NoticeListRow): boolean {
  return row.details === undefined && !row.detailLoading;
}

export function patchNotice(rows: NoticeListRow[], id: string, patch: Partial<NoticeListRow>): NoticeListRow[] {
  return rows.map((n) => (n.id === id ? { ...n, ...patch } : n));
}
