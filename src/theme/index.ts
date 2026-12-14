/**
 * 웹(styles/theme.ts·typography.ts)과 같은 브랜드 토큰.
 * 웹은 html font-size 10px 기준 rem 이라 1.6rem = 16pt 로 옮겼다.
 */
import type { TextStyle } from "react-native";

export const colors = {
  primary50: "#f3eef8",
  primary100: "#e6dcf0",
  primary200: "#c9b8e0",
  primary300: "#a88bca",
  primary400: "#7a5aab",
  primary500: "#5c3d8f",
  primary600: "#4B0082",
  primary700: "#3d0069",
  primary800: "#2f0051",
  primary900: "#22003a",
  white: "#FFFFFF",
  warmCream: "#FFFAF8",
  buddingPeach: "#F5D8D0",
  charcoal: "#3D3D3D",
  warmGray: "#6B6B6B",
  text900: "#3D3D3D",
  text700: "#6B6B6B",
  border200: "#9B8A99",
  /** 얇은 구분선 — 웹 border200 은 진해서 카드 테두리에는 투명도를 낮춰 쓴다 */
  hairline: "rgba(155, 138, 153, 0.28)",
  mutedMauve: "#9B8A99",
  dustyGold: "#C9A962",
  dustyRose: "#C9A090",
  bg50: "#FFFAF8",
  bg100: "#F5D8D0",
  danger: "#C0392B",
  success: "#2E7D32",
} as const;

export const radii = { pill: 999, md: 12, lg: 16 } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const shadow = {
  soft: {
    shadowColor: "#4B0082",
    shadowOpacity: 0.1,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 12 },
    elevation: 4,
  },
} as const;

export const typography = {
  h1: { fontSize: 32, fontWeight: "700", lineHeight: 39, letterSpacing: -0.64 },
  h2: { fontSize: 28, fontWeight: "700", lineHeight: 35, letterSpacing: -0.56 },
  h3: { fontSize: 24, fontWeight: "700", lineHeight: 31, letterSpacing: -0.48 },
  title: { fontSize: 18, fontWeight: "700", lineHeight: 24, letterSpacing: -0.36 },
  body1: { fontSize: 16, fontWeight: "500", lineHeight: 23 },
  body2: { fontSize: 14, fontWeight: "500", lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: "500", lineHeight: 17 },
  buttonLg: { fontSize: 16, fontWeight: "700", lineHeight: 19 },
  buttonMd: { fontSize: 14, fontWeight: "600", lineHeight: 17 },
} satisfies Record<string, TextStyle>;

export const theme = { colors, radii, spacing, shadow, typography };
export type Theme = typeof theme;
