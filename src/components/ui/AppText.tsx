import { StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { colors, typography } from "@/theme";

export type TextVariant = keyof typeof typography;

type Props = TextProps & {
  variant?: TextVariant;
  color?: string;
};

/** 글자 크기 대비 줄 높이 (한글은 1.35 아래로 내려가면 위아래가 잘린다) */
const LINE_RATIO = 1.4;

/**
 * style 에서 글자 크기만 바꾸고 줄 높이를 안 줬으면, variant 의 줄 높이 대신 새 크기에 맞는 줄 높이를 쓴다.
 * (예: variant body2 의 줄 높이 20 이 fontSize 22 제목에 남으면 글자가 잘린다)
 */
export function resolveLineHeight(variant: TextVariant, style: TextProps["style"]): number | undefined {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  if (flat.lineHeight != null || flat.fontSize == null) return undefined;
  const base = typography[variant];
  if (flat.fontSize === base.fontSize) return undefined;
  return Math.max(Math.round(flat.fontSize * LINE_RATIO), flat.fontSize + 4);
}

/** 브랜드 타이포그래피를 적용한 Text. 기본은 body2 · text900 */
export default function AppText({ variant = "body2", color = colors.text900, style, ...rest }: Props) {
  const lineHeight = resolveLineHeight(variant, style);
  return <Text {...rest} style={[typography[variant], { color }, style, lineHeight != null && { lineHeight }]} />;
}
