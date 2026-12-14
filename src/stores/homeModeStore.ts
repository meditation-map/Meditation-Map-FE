import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import type { HomeMode } from "@/components/home/homeModel";

const KEY = "bium-home-mode";

/** 메인 화면 요가 / 명상 모드 — 마지막 선택을 기기에 기억한다 */
interface HomeModeState {
  mode: HomeMode;
  setMode: (mode: HomeMode) => void;
  load: () => Promise<void>;
}

export const useHomeModeStore = create<HomeModeState>((set) => ({
  mode: "yoga",
  setMode: (mode) => {
    set({ mode });
    void AsyncStorage.setItem(KEY, mode).catch(() => undefined);
  },
  load: async () => {
    try {
      const v = await AsyncStorage.getItem(KEY);
      if (v === "yoga" || v === "meditation") set({ mode: v });
    } catch {
      // 기본값 유지
    }
  },
}));
