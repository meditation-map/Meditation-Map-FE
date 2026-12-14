import { create } from "zustand";

/** 앱 안 시작 화면(AppSplash)이 다 사라졌는지 — 광고 모달 등은 그 뒤에 띄운다 */
export const useSplashStore = create<{ done: boolean; finish: () => void }>((set) => ({
  done: false,
  finish: () => set({ done: true }),
}));
