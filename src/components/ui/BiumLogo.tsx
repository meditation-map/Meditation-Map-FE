import Svg, { Circle, G, Path } from "react-native-svg";

/** 서비스 로고 (assets/images/brand/logo.svg — 선 굵기 52, 둥근 끝). 원본 512×512 에서 여백을 잘라 글자만 보여 준다 */
const VIEWBOX = "64 160 416 192";
const RATIO = 416 / 192;

export const BIUM_NAVY = "#24466B";

type Props = {
  /** 글자 높이 (가로는 비율대로) */
  height?: number;
  color?: string;
  accessibilityLabel?: string;
};

export default function BiumLogo({ height = 28, color = BIUM_NAVY, accessibilityLabel = "bium" }: Props) {
  return (
    <Svg width={height * RATIO} height={height} viewBox={VIEWBOX} accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <G fill="none" stroke={color} strokeWidth={52} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M 90 186 L 90 326" />
        <Path d="M 168 326 L 168 186 L 218 186 A 38 38 0 0 1 218 262 L 168 262 M 211 262 L 251 326" />
        <Circle cx={384} cy={256} r={70} />
      </G>
    </Svg>
  );
}
