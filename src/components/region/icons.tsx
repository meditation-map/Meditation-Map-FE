import Svg, { Circle, Line, Path, Polygon } from "react-native-svg";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

type IconProps = { size?: number; color?: string };

/** 웹 KeywordSearchBar 의 돋보기 */
export function SearchIcon({ size = 18, color }: IconProps) {
  const accent = useAccent();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? accent.p600} strokeWidth={2}>
      <Circle cx={11} cy={11} r={7} />
      <Line x1={16.65} y1={16.65} x2={21} y2={21} />
    </Svg>
  );
}

/** 닫기(×) */
export function CloseIcon({ size = 18, color = colors.text700 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
      <Path d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

/** 필터(깔때기) */
export function FilterIcon({ size = 22, color = colors.text900 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
      <Polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </Svg>
  );
}
