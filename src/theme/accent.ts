/**
 * 앱 전체 포인트 색 — 메인의 요가 / 명상 모드를 따라 바뀐다 (요가 초록 · 명상 보라).
 * 화면에서는 고정값 colors.primaryNNN 대신 useAccent() 의 pNNN 을 쓴다.
 * (StyleSheet.create 는 처음 한 번만 계산되므로 포인트 색은 스타일시트 밖에서 inline 으로 준다)
 */
import type { HomeMode } from "@/components/home/homeModel";
import { useHomeModeStore } from "@/stores/homeModeStore";

export type AccentScale = {
  p50: string;
  p100: string;
  p200: string;
  p300: string;
  p400: string;
  p500: string;
  p600: string;
  p700: string;
  p800: string;
  p900: string;
  /** 밝은 강조 (링크·진행 막대·카운터 — 시안 secondary) */
  vivid: string;
  /** 연한 강조 배경 (선택 칩 테두리·진행 막대 바탕) */
  tint: string;
};

export const ACCENTS: Record<HomeMode, AccentScale> = {
  meditation: {
    p50: "#f3eef8",
    p100: "#e6dcf0",
    p200: "#c9b8e0",
    p300: "#a88bca",
    p400: "#7a5aab",
    p500: "#5c3d8f",
    p600: "#4B0082",
    p700: "#3d0069",
    p800: "#2f0051",
    p900: "#22003a",
    vivid: "#712AE2",
    tint: "#EADDFF",
  },
  yoga: {
    p50: "#EEF5EE",
    p100: "#DCEBDC",
    p200: "#BFD8C0",
    p300: "#9DBF9E",
    p400: "#719B72",
    p500: "#4F7A55",
    p600: "#2E5339",
    p700: "#25452F",
    p800: "#1C3624",
    p900: "#13261A",
    vivid: "#4F8A57",
    tint: "#DCEBDC",
  },
};

/** 지금 모드의 포인트 색 (모드가 바뀌면 다시 그려진다) */
export function useAccent(): AccentScale {
  return ACCENTS[useHomeModeStore((s) => s.mode)];
}

/** 컴포넌트 밖(지도 마커 등)에서 쓸 때 — 다시 그려지지 않으니 화면에서는 useAccent() */
export function getAccent(): AccentScale {
  return ACCENTS[useHomeModeStore.getState().mode];
}
