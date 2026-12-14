import { Image } from "expo-image";
import { router, Stack } from "expo-router";
import { StyleSheet } from "react-native";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Screen from "@/components/ui/Screen";
import { colors, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

const owlImg: number = require("../../assets/images/brand/owl-question.png");

/** 없는 경로 (웹 NotFoundPage) */
export default function NotFoundScreen() {
  const accent = useAccent();
  return (
    <Screen scroll={false} contentStyle={styles.center}>
      <Stack.Screen options={{ title: "", headerShown: false }} />
      <Image source={owlImg} style={styles.owl} contentFit="contain" accessibilityLabel="고개를 갸웃하는 부엉이" />
      {/* 그림자는 포인트 색 25% (명상 모드면 rgba(75, 0, 130, 0.25)) */}
      <AppText style={[styles.code, { textShadowColor: `${accent.p600}40` }]} color={accent.p600}>
        404
      </AppText>
      <AppText variant="title" color={colors.text700}>
        Oops!
      </AppText>
      <AppText variant="body1" color={colors.text700}>
        페이지를 찾을 수 없습니다.
      </AppText>
      <Button title="홈으로" size="lg" style={styles.home} onPress={() => router.replace("/")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center", gap: spacing.sm },
  owl: { width: 140, height: 140, marginBottom: spacing.md },
  code: {
    fontSize: 88,
    lineHeight: 96,
    fontWeight: "800",
    letterSpacing: -1.5,
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 8,
  },
  home: { marginTop: spacing.lg, minWidth: 160 },
});
