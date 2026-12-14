import type { HomeMode } from "@/components/home/homeModel";

/** 시안 메인 화면 색 — 요가는 초록, 명상은 보라 */
export type HomePalette = {
  deep: string; // 진한 카드·선택 칩·버튼
  accent: string; // 모드 토글·별·링크
  soft: string; // 밝은 배지
  border: string; // 카드 테두리
  heroFrom: string; // 배너 왼쪽 그라데이션
  heroVia: string;
  cta: string; // "예약 신청하기"
  label: string; // "요가원" / "명상지"
  placeWord: string; // "요가원" / "명상 스팟"
  programTitle: string;
  programSubtitle: string;
  exclusiveBadge: string; // "요가 전용" / "명상 전용"
};

export const HOME_PALETTE: Record<HomeMode, HomePalette> = {
  yoga: {
    deep: "#2E5339",
    accent: "#719B72",
    soft: "#EBF3EB",
    border: "#E4EFE4",
    heroFrom: "rgba(30,56,38,0.95)",
    heroVia: "rgba(46,83,57,0.7)",
    cta: "#719B72",
    label: "요가원",
    placeWord: "요가원",
    programTitle: "추천 요가 클래스 & 프로그램",
    programSubtitle: "호흡과 정렬을 깨우는 프리미엄 수련",
    exclusiveBadge: "요가 전용",
  },
  meditation: {
    deep: "#3B0764",
    accent: "#4B0082",
    soft: "#EADDFF",
    border: "#EDE3F1",
    heroFrom: "rgba(34,0,58,0.95)",
    heroVia: "rgba(75,0,130,0.7)",
    cta: "#2E0052",
    label: "명상지",
    placeWord: "명상 스팟",
    programTitle: "추천 명상 센터 & 프로그램",
    programSubtitle: "지친 심신을 깨끗이 비워내는 시간",
    exclusiveBadge: "명상 전용",
  },
};

export const HOME_BG = "#FFF8F8";
export const HOME_INK = "#1E1B1C";
export const HOME_INK_SOFT = "#4C4451";
