/**
 * 첫 화면 슬라이드 데이터와 계산 (화면 없이 테스트할 수 있게 분리).
 *
 * 1번 시안 원본(welcome-bg.jpg), 2번 명상 공간(welcome-space.jpg), 3번 전문가 수업(welcome-expert.jpg).
 * 새 사진이 생기면 `image` 만 바꾸면 된다 (가로/세로 비율 `aspect` 도 같이).
 */

export type WelcomeSlide = {
  key: string;
  title: string;
  highlight: string;
  body: string;
  image: number;
  /** 사진 가로/세로 비율 */
  aspect: number;
  /** 남는 가로 폭을 어디서 자를지 (0=왼쪽 끝, 1=오른쪽 끝) */
  focusX: number;
  /** 화면 높이 대비 확대 배율 (1=세로 꽉 차게) */
  zoom: number;
};

const photo: number = require("../../../assets/images/welcome-bg.jpg");
const PHOTO_ASPECT = 1200 / 896;
const expertPhoto: number = require("../../../assets/images/welcome-expert.jpg");
const EXPERT_ASPECT = 848 / 1264;
const spacePhoto: number = require("../../../assets/images/welcome-space.jpg");
const SPACE_ASPECT = 848 / 1264;

export const WELCOME_SLIDES: WelcomeSlide[] = [
  {
    key: "rest",
    title: "지친 일상에 머무는",
    highlight: "오롯한 쉼과 호흡",
    body: "당신만을 위한 요가 수련과 명상 스팟을 만나보세요.",
    image: photo,
    aspect: PHOTO_ASPECT,
    focusX: 0.45,
    zoom: 1,
  },
  {
    key: "map",
    title: "내 주변 가까운",
    highlight: "명상·요가 공간",
    body: "지도에서 지역별 명상 장소를 한눈에 찾아보세요.",
    image: spacePhoto,
    aspect: SPACE_ASPECT,
    focusX: 0.5, // 정원으로 열린 문과 방석이 가운데 오게
    zoom: 1,
  },
  {
    key: "expert",
    title: "믿을 수 있는",
    highlight: "전문가와 함께",
    body: "명상·요가 전문가의 클래스를 둘러보고 찜해 두세요.",
    image: expertPhoto,
    aspect: EXPERT_ASPECT,
    focusX: 0.6, // 오른쪽 강사와 앞쪽 수강생이 함께 들어오게
    zoom: 1,
  },
];

/** 자동 넘김 간격 */
export const AUTO_ADVANCE_MS = 4500;

/** 마지막 다음은 처음으로 돈다 */
export function nextSlideIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return (index + 1) % count;
}

/** 가로 스크롤 위치 → 슬라이드 번호 (범위를 넘지 않게) */
export function slideIndexFromOffset(offsetX: number, pageWidth: number, count: number): number {
  if (pageWidth <= 0 || count <= 0) return 0;
  const i = Math.round(offsetX / pageWidth);
  return Math.min(Math.max(i, 0), count - 1);
}

/**
 * 화면(w×h)을 빈틈없이 덮도록 사진 크기와 위치를 정한다 — CSS `object-fit: cover` + `object-position` 과 같은 셈.
 * 확대(zoom)하면 세로로도 남는 부분이 생기므로 위아래는 가운데에 맞춘다.
 */
export function coverFrame(screenW: number, screenH: number, aspect: number, focusX: number, zoom = 1) {
  const height = Math.max(screenH, screenW / aspect) * zoom;
  const width = height * aspect;
  return {
    width,
    height,
    left: -(width - screenW) * focusX,
    top: -(height - screenH) / 2,
  };
}
