import { create } from "zustand";

const KEY = "iro-admin-demo";

/** 로컬 개발 주소에서만 둘러보기를 연다 (배포된 관리자에는 버튼이 없다) */
export function isLocalHost(): boolean {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname;
  return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h.endsWith(".local") || /^192\.168\.|^10\./.test(h);
}

const initial = () => {
  try {
    return isLocalHost() && sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** 로컬 둘러보기 — 탭을 닫기 전까지(sessionStorage) 유지 */
export const useAdminDemo = create<{ on: boolean; enter: () => void; exit: () => void }>((set) => ({
  on: initial(),
  enter: () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      // 저장 못 해도 이번 화면에서는 둘러볼 수 있다
    }
    set({ on: true });
  },
  exit: () => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      // 무시
    }
    set({ on: false });
  },
}));

export const isAdminDemo = () => useAdminDemo.getState().on;
