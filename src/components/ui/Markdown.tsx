import { useMemo } from "react";
import { Linking, StyleSheet } from "react-native";
import MarkdownDisplay from "react-native-markdown-display";
import { colors, typography } from "@/theme";
import { useAccent, type AccentScale } from "@/theme/accent";

type Props = {
  children: string | null | undefined;
  /** 한 줄 소개처럼 작게 */
  compact?: boolean;
};

/** 웹 MarkdownContent/MarkdownText 대응. 링크는 외부 브라우저로 연다. */
export default function Markdown({ children, compact }: Props) {
  const accent = useAccent();
  // 포인트 색이 모드를 따라가므로 스타일도 모드가 바뀔 때 다시 만든다
  const style = useMemo(() => stylesFor(accent, !!compact), [accent, compact]);
  const text = (children ?? "").trim();
  if (!text) return null;
  return (
    <MarkdownDisplay
      style={style}
      onLinkPress={(url) => {
        void Linking.openURL(url);
        return false;
      }}
    >
      {text}
    </MarkdownDisplay>
  );
}

function stylesFor(accent: AccentScale, compact: boolean) {
  const base = {
    body: { ...typography.body1, color: colors.text900 },
    paragraph: { marginTop: 0, marginBottom: 8 },
    strong: { fontWeight: "700" as const, color: colors.text900 },
    link: { color: accent.p600, textDecorationLine: "underline" as const },
    heading1: { ...typography.title, marginVertical: 8 },
    heading2: { ...typography.title, marginVertical: 6 },
    heading3: { ...typography.body1, fontWeight: "700" as const, marginVertical: 4 },
    bullet_list: { marginBottom: 8 },
    ordered_list: { marginBottom: 8 },
    blockquote: { backgroundColor: accent.p50, borderLeftColor: accent.p300, paddingHorizontal: 12 },
    code_inline: { backgroundColor: accent.p50, color: accent.p700 },
    hr: { backgroundColor: colors.hairline },
  };
  if (!compact) return StyleSheet.create(base);
  return StyleSheet.create({
    ...base,
    body: { ...typography.body2, color: colors.text700 },
    paragraph: { marginTop: 0, marginBottom: 0 },
  });
}
