import type { ReactNode } from "react";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { resolveFacilityKey } from "@/data/facilities";
import { useAccent } from "@/theme/accent";

/*
 * 시설 아이콘 — 웹 data/facilities.tsx 의 SVG 를 react-native-svg 로 그대로 옮겼다.
 * 24px 뷰박스, 선 굵기 2. 카탈로그에 없는 값에는 물음표 아이콘이 붙는다.
 */
const ICONS: Record<string, ReactNode> = {
  "meditation-hall": (
    <>
      <Path d="M3 10 12 4l9 6" />
      <Path d="M5 10v9M12 10v9M19 10v9" />
      <Path d="M3 20h18" />
    </>
  ),
  "yoga-room": (
    <>
      <Circle cx="12" cy="4.5" r="2" />
      <Path d="M12 7v5" />
      <Path d="M7.5 9h9" />
      <Path d="M12 12 8 20M12 12l4 8" />
    </>
  ),
  "group-room": (
    <>
      <Circle cx="9" cy="8" r="3" />
      <Path d="M3 20a6 6 0 0 1 12 0" />
      <Path d="M16.5 5.3a3 3 0 0 1 0 5.4" />
      <Path d="M18 14.4a6 6 0 0 1 3 5.6" />
    </>
  ),
  "private-room": (
    <>
      <Rect x="5" y="3" width="14" height="18" rx="1.5" />
      <Circle cx="15" cy="12" r="1" />
    </>
  ),
  lounge: (
    <>
      <Path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3" />
      <Rect x="2" y="11" width="20" height="6" rx="2" />
      <Path d="M6 17v2M18 17v2" />
    </>
  ),
  garden: (
    <>
      <Path d="M11 20A7 7 0 0 1 4 13c0-5.5 4.5-9 16-9 0 8-4.5 16-9 16z" />
      <Path d="M4 21c2.5-5.5 6-8.5 10-10" />
    </>
  ),
  outdoor: (
    <>
      <Circle cx="7" cy="6" r="2.5" />
      <Path d="M3 20l5.5-7 3.5 4.5L15 13l6 7" />
      <Path d="M2 20h20" />
    </>
  ),
  library: (
    <>
      <Path d="M4 4h5a3 3 0 0 1 3 3v13a2.5 2.5 0 0 0-2.5-2H4z" />
      <Path d="M20 4h-5a3 3 0 0 0-3 3v13a2.5 2.5 0 0 1 2.5-2H20z" />
    </>
  ),
  wifi: (
    <>
      <Path d="M5 12.6a11 11 0 0 1 14 0" />
      <Path d="M1.5 9a16 16 0 0 1 21 0" />
      <Path d="M8.5 16.1a6 6 0 0 1 7 0" />
      <Path d="M12 20h.01" />
    </>
  ),
  parking: (
    <>
      <Rect x="3" y="3" width="18" height="18" rx="3" />
      <Path d="M9.5 17V7h3.2a3.4 3.4 0 0 1 0 6.8H9.5" />
    </>
  ),
  locker: (
    <>
      <Rect x="4" y="3" width="16" height="18" rx="2" />
      <Path d="M4 12h16" />
      <Path d="M8.5 7.5h2M8.5 16.5h2" />
    </>
  ),
  shower: (
    <>
      <Path d="M12 3v3.5" />
      <Path d="M6 11a6 6 0 0 1 12 0z" />
      <Path d="M8.5 15v1.5M12 15v2.5M15.5 15v1.5M10 19.5v1M14 19.5v1" />
    </>
  ),
  "changing-room": (
    <>
      <Path d="M12 7.5a2 2 0 1 1 2 2c-1.1 0-2 .9-2 2" />
      <Path d="m12 11.5-8.4 6.1A1 1 0 0 0 4.2 19.5h15.6a1 1 0 0 0 .6-1.8z" />
    </>
  ),
  restroom: (
    <>
      <Circle cx="7" cy="4" r="2" />
      <Path d="M7 7a3 3 0 0 0-3 3v4h2v6h2v-6h2v-4a3 3 0 0 0-3-3z" />
      <Circle cx="17" cy="4" r="2" />
      <Path d="m17 7-3 8h2v5h2v-5h2z" />
    </>
  ),
  elevator: (
    <>
      <Rect x="4" y="3" width="16" height="18" rx="2" />
      <Path d="M12 3v18" />
      <Path d="m7 10 1.5-2L10 10" />
      <Path d="m14 14 1.5 2L17 14" />
    </>
  ),
  "barrier-free": (
    <>
      <Circle cx="15" cy="4" r="1.6" />
      <Path d="M11 7.5 8 9l-3-2.5" />
      <Path d="M11 7.5v5h5l2 7" />
      <Circle cx="11" cy="16.5" r="4.5" />
    </>
  ),
  aircon: (
    <>
      <Path d="M12 2v20" />
      <Path d="m4.5 6.5 15 11M19.5 6.5l-15 11" />
      <Path d="m9.5 4 2.5 2.5L14.5 4M9.5 20l2.5-2.5 2.5 2.5" />
    </>
  ),
  water: <Path d="M12 3s6.5 6.8 6.5 10.5a6.5 6.5 0 0 1-13 0C5.5 9.8 12 3 12 3z" />,
  charging: <Path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  tea: (
    <>
      <Path d="M18 8h1a3.5 3.5 0 0 1 0 7h-1" />
      <Path d="M3 8h15v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" />
      <Path d="M7 2v3M11 2v3" />
    </>
  ),
  meal: (
    <>
      <Path d="M6 3v7a2 2 0 0 0 4 0V3" />
      <Path d="M8 10v11" />
      <Path d="M17 3c-1.4 2-2 4-2 6s.9 3 2 3 2-1 2-3-.6-4-2-6z" />
      <Path d="M17 12v9" />
    </>
  ),
  vegan: (
    <>
      <Path d="M12 21V10" />
      <Path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6z" />
      <Path d="M12 14c0-3.2 2.4-5 6-5 0 3.2-2.4 5-6 5z" />
    </>
  ),
  mat: (
    <>
      <Rect x="2" y="8.5" width="15" height="7" rx="3.5" />
      <Path d="M17 8.5a3.5 3.5 0 0 1 0 7" />
      <Path d="M6 8.5v7" />
    </>
  ),
  cushion: (
    <>
      <Rect x="3" y="7" width="18" height="10" rx="4" />
      <Path d="M7.5 7v10M16.5 7v10" />
    </>
  ),
  "singing-bowl": (
    <>
      <Path d="M3.5 10h17a8.5 8.5 0 0 1-17 0z" />
      <Path d="M8.5 6.5C8.5 5.1 10 4 12 4s3.5 1.1 3.5 2.5" />
    </>
  ),
  incense: (
    <>
      <Path d="M12 20V9" />
      <Path d="M12 9c-2.2-2.2-1.2-5.4 0-7 1.2 1.6 2.2 4.8 0 7z" />
      <Path d="M8.5 20h7" />
    </>
  ),
  stay: (
    <>
      <Path d="M2 5v15" />
      <Path d="M2 9h16a3 3 0 0 1 3 3v8" />
      <Path d="M2 18h19" />
      <Path d="M7 9v5" />
    </>
  ),
  "temple-stay": (
    <>
      <Path d="M3 8h18L12 3z" />
      <Path d="M5 12h14l-2-4H7z" />
      <Path d="M7.5 20.5V15h9v5.5" />
      <Path d="M4 20.5h16" />
    </>
  ),
  sauna: (
    <>
      <Path d="M5 20.5h14" />
      <Circle cx="9" cy="17.5" r="2" />
      <Circle cx="15" cy="17.5" r="2" />
      <Path d="M9 12c0-2 2-2.2 2-4.2M15 12c0-2 2-2.2 2-4.2" />
    </>
  ),
  quiet: (
    <>
      <Path d="M11 5 6.5 9H3v6h3.5L11 19z" />
      <Path d="m16 9.5 5 5M21 9.5l-5 5" />
    </>
  ),
  pet: (
    <>
      <Circle cx="6.5" cy="9.5" r="1.8" />
      <Circle cx="11" cy="6.5" r="1.8" />
      <Circle cx="16" cy="8" r="1.8" />
      <Circle cx="19" cy="12.5" r="1.6" />
      <Path d="M12.5 12c-3 0-5.5 2.4-5.5 5s2.5 4 5.5 4 5.5-1.4 5.5-4-2.5-5-5.5-5z" />
    </>
  ),
  kids: (
    <>
      <Circle cx="12" cy="6.5" r="3.5" />
      <Path d="M9 21v-4.5H7.5V14a4.5 4.5 0 0 1 9 0v2.5H15V21" />
    </>
  ),
  card: (
    <>
      <Rect x="2" y="5" width="20" height="14" rx="2.5" />
      <Path d="M2 10h20" />
      <Path d="M6 15h4" />
    </>
  ),
  reservation: (
    <>
      <Rect x="3" y="5" width="18" height="16" rx="2.5" />
      <Path d="M3 10h18" />
      <Path d="M8 3v4M16 3v4" />
      <Path d="m9 15 2 2 4-4" />
    </>
  ),
};

const FALLBACK_ICON = (
  <>
    <Circle cx="12" cy="12" r="9.5" />
    <Path d="M12 8v4.5M12 16h.01" />
  </>
);

type Props = {
  /** 저장된 값(키 또는 예전 자유 문자열) */
  name: string;
  size?: number;
  color?: string;
};

export default function FacilityIcon({ name, size = 18, color }: Props) {
  const accent = useAccent();
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color ?? accent.p600}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {ICONS[resolveFacilityKey(name)] ?? FALLBACK_ICON}
    </Svg>
  );
}

/** 테스트용 — 아이콘이 있는 키 목록 */
export const FACILITY_ICON_KEYS = Object.keys(ICONS);
