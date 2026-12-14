import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";
import AppText from "@/components/ui/AppText";
import type { ExpertProgram } from "@/services/meditation/types";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = { program: ExpertProgram; onPress: () => void };

/** 전문가 클래스 카드 (웹 ProgramCardButton 대응) */
export default function ProgramCard({ program, onPress }: Props) {
  const past = program.status === "past";
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${program.title} 클래스 상세`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { borderColor: accent.p100 }, pressed && { borderColor: accent.p300 }]}
    >
      {program.imageUrl ? <Image source={{ uri: program.imageUrl }} style={styles.image} contentFit="cover" /> : null}
      <View style={styles.body}>
        <View style={[styles.badge, { backgroundColor: accent.p100 }, past && styles.badgePast]}>
          <AppText variant="caption" color={past ? colors.text700 : accent.p700} style={{ fontWeight: "600" }}>
            {past ? "종료" : "진행 중"}
          </AppText>
        </View>
        <AppText variant="body1" style={{ fontWeight: "700" }}>
          {program.title}
        </AppText>
        <AppText variant="body2" color={colors.text700}>
          {program.description}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 14,
    borderWidth: 1,
    borderRadius: radii.lg,
    overflow: "hidden",
    backgroundColor: colors.white,
  },
  image: { width: "100%", height: 140 },
  body: { paddingVertical: 14, paddingHorizontal: spacing.lg, gap: 6 },
  badge: {
    alignSelf: "flex-start",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  badgePast: { backgroundColor: colors.bg100 },
});
