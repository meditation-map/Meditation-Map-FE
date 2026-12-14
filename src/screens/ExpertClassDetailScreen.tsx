import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Screen from "@/components/ui/Screen";
import { useExpertDetail } from "@/components/expert/useExpertDetail";
import { colors, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

/** 전문가 클래스 상세 (웹 MeditationExpertClassDetailPage) */
export default function ExpertClassDetailScreen() {
  const accent = useAccent();
  const { expertId, programId } = useLocalSearchParams<{ expertId: string; programId: string }>();
  const { loading, expert, error, reload } = useExpertDetail(expertId);
  const program = expert?.programs.find((p) => p.id === programId);

  if (loading || error || !expert || !program) {
    return (
      <Screen edges={["left", "right"]}>
        <Stack.Screen options={{ title: "클래스" }} />
        <View style={styles.state}>
          {loading ? (
            <>
              <ActivityIndicator color={accent.p600} />
              <AppText variant="body1" color={colors.text700}>
                불러오는 중…
              </AppText>
            </>
          ) : error ? (
            <>
              <AppText variant="body1" color={colors.text700} style={styles.centerText}>
                {error}
              </AppText>
              <Button title="다시 시도" variant="secondary" onPress={reload} />
            </>
          ) : (
            <AppText variant="body1" color={colors.text700}>
              클래스 정보를 찾을 수 없어요.
            </AppText>
          )}
        </View>
      </Screen>
    );
  }

  const past = program.status === "past";

  return (
    <Screen edges={["left", "right"]} padded={false}>
      <Stack.Screen options={{ title: "클래스 상세" }} />
      {program.imageUrl ? (
        <Image source={{ uri: program.imageUrl }} style={styles.hero} contentFit="cover" />
      ) : (
        <View style={{ height: spacing.sm }} />
      )}
      <View style={styles.main}>
        <View style={[styles.badge, { backgroundColor: accent.p100 }, past && styles.badgePast]}>
          <AppText variant="caption" color={past ? colors.text700 : accent.p700} style={{ fontWeight: "600" }}>
            {past ? "종료된 프로그램" : "진행 중"}
          </AppText>
        </View>
        <AppText variant="h3">{program.title}</AppText>
        <AppText variant="body1" color={colors.text700} style={styles.body}>
          {program.description}
        </AppText>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() => {
            // 전문가 상세에서 들어왔으면 뒤로, 딥링크로 바로 들어왔으면 전문가 상세로
            if (router.canGoBack()) router.back();
            else router.replace({ pathname: "/expert/[expertId]", params: { expertId: expert.id } });
          }}
          style={styles.expertLink}
        >
          <AppText variant="body2" color={accent.p600} style={styles.underline}>
            ← {expert.name} 프로필로 돌아가기
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  state: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, paddingVertical: spacing.xxl },
  centerText: { textAlign: "center" },
  hero: { width: "100%", height: 240, backgroundColor: colors.bg100 },
  main: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 28, gap: 14 },
  badge: { alignSelf: "flex-start", paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
  badgePast: { backgroundColor: colors.bg100 },
  body: { lineHeight: 27 },
  expertLink: { marginTop: spacing.md, alignSelf: "flex-start" },
  underline: { fontWeight: "600", textDecorationLine: "underline" },
});
