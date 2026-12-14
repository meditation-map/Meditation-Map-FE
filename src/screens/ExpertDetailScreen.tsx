import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Markdown from "@/components/ui/Markdown";
import Screen from "@/components/ui/Screen";
import { findProgramForClassLabel, splitPrograms } from "@/components/expert/expertPrograms";
import ProgramCard from "@/components/expert/ProgramCard";
import ReviewsSheet from "@/components/expert/ReviewsSheet";
import { useExpertDetail } from "@/components/expert/useExpertDetail";
import { regionNameById } from "@/data/koreaRegions";
import { formatFiveStarRow } from "@/services/meditation/starRating";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

/** 명상 전문가 상세 (웹 MeditationExpertDetailPage) */
export default function ExpertDetailScreen() {
  const { expertId } = useLocalSearchParams<{ expertId: string }>();
  const { loading, expert, linkedPlace, error, reload } = useExpertDetail(expertId, true);
  const [allReviewsOpen, setAllReviewsOpen] = useState(false);
  const accent = useAccent();

  if (loading || error || !expert) {
    return (
      <Screen edges={["left", "right"]}>
        <Stack.Screen options={{ title: "전문가" }} />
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
              프로필을 찾을 수 없어요.
            </AppText>
          )}
        </View>
      </Screen>
    );
  }

  const { ongoing, past } = splitPrograms(expert.programs);
  const openProgram = (programId: string) =>
    router.push({ pathname: "/expert/[expertId]/class/[programId]", params: { expertId: expert.id, programId } });

  return (
    <Screen edges={["left", "right"]} padded={false}>
      <Stack.Screen options={{ title: "명상 전문가" }} />

      <View style={styles.hero}>
        {expert.avatarUrl ? (
          <Image source={{ uri: expert.avatarUrl }} style={[styles.avatar, { borderColor: accent.p200 }]} contentFit="cover" />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback, { borderColor: accent.p200, backgroundColor: accent.p50 }]}>
            <AppText variant="h2" color={accent.p600}>
              {expert.name.trim()[0] ?? "명"}
            </AppText>
          </View>
        )}
        <AppText variant="h3" style={styles.name}>
          {expert.name}
        </AppText>
        <View style={[styles.chips, styles.chipsCenter]}>
          {expert.specialties.map((s) => (
            <View key={s} style={[styles.specChip, { backgroundColor: accent.p50 }]}>
              <AppText variant="caption" color={accent.p700}>
                {s}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      <Section title="자기소개">
        <Markdown>{expert.intro}</Markdown>
      </Section>

      <Section title="학위·이수">
        <Bullets lines={[...expert.degrees, ...expert.certificates]} />
      </Section>

      <Section title="경력">
        <Bullets lines={expert.careers} />
      </Section>

      <Section title="클래스·분야">
        <View style={styles.chips}>
          {expert.classTypes.map((c) => {
            const linked = findProgramForClassLabel(expert, c);
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={linked ? `${linked.title} 상세 보기` : "등록된 클래스가 없어요"}
                accessibilityState={{ disabled: !linked }}
                disabled={!linked}
                onPress={() => linked && openProgram(linked.id)}
                style={({ pressed }) => [
                  styles.specChip,
                  { backgroundColor: accent.p50 },
                  styles.classChip,
                  !linked && { opacity: 0.55 },
                  pressed && { backgroundColor: accent.p100, borderColor: accent.p200 },
                ]}
              >
                <AppText variant="caption" color={accent.p700}>
                  {c}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="센터·활동 지역">
        {expert.hasCenter && expert.centerSummary ? <Body>{expert.centerSummary}</Body> : null}
        {expert.hasCenter && expert.centerAddress ? <Body>{expert.centerAddress}</Body> : null}
        {expert.hasCenter && expert.centerPlaceId && linkedPlace ? (
          <Button
            title={`연결된 명상지 보기 — ${linkedPlace.name}`}
            style={styles.centerLink}
            onPress={() => router.push({ pathname: "/place/[placeId]", params: { placeId: expert.centerPlaceId! } })}
          />
        ) : null}
        {!expert.hasCenter && expert.activityAreas && expert.activityAreas.length > 0 ? (
          <Body>주 활동 반경: {expert.activityAreas.map(regionNameById).join(", ")}</Body>
        ) : null}
      </Section>

      <Section title="진행 중인 클래스">
        {ongoing.length === 0 ? <Body>현재 모집 중인 공개 일정이 없어요.</Body> : null}
        {ongoing.map((p) => (
          <ProgramCard key={p.id} program={p} onPress={() => openProgram(p.id)} />
        ))}
      </Section>

      {past.length > 0 ? (
        <Section title="이전 프로그램">
          {past.map((p) => (
            <ProgramCard key={p.id} program={p} onPress={() => openProgram(p.id)} />
          ))}
        </Section>
      ) : null}

      {expert.reviews.length > 0 ? (
        <Section title="후기">
          {expert.reviews.slice(0, 2).map((r, i) => (
            <View key={`${r.author}-${i}`} style={styles.review}>
              <AppText variant="body2" style={{ fontWeight: "600" }}>
                {r.author}
                {r.rating != null ? ` · ${formatFiveStarRow(r.rating)}` : ""}
              </AppText>
              <AppText variant="body2" color={colors.text700} numberOfLines={4}>
                {r.body}
              </AppText>
            </View>
          ))}
          {expert.reviews.length > 2 ? <Body>외 {expert.reviews.length - 2}건의 후기가 더 있어요.</Body> : null}
          <Button
            title={`전체 후기 보기 · ${expert.reviews.length}건`}
            variant="secondary"
            onPress={() => setAllReviewsOpen(true)}
          />
        </Section>
      ) : null}

      <ReviewsSheet open={allReviewsOpen} onClose={() => setAllReviewsOpen(false)} heading="후기" reviews={expert.reviews} />
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="title">{title}</AppText>
      {children}
    </View>
  );
}

function Body({ children }: { children: React.ReactNode }) {
  return (
    <AppText variant="body1" color={colors.text700} style={styles.bodyText}>
      {children}
    </AppText>
  );
}

function Bullets({ lines }: { lines: string[] }) {
  return (
    <View style={styles.bullets}>
      {lines.map((line, i) => (
        <View key={`${line}-${i}`} style={styles.bulletRow}>
          <AppText variant="body1" color={colors.text700}>
            •
          </AppText>
          <AppText variant="body1" color={colors.text700} style={styles.flex}>
            {line}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, paddingVertical: spacing.xxl },
  centerText: { textAlign: "center" },
  hero: { alignItems: "center", paddingTop: spacing.sm, paddingHorizontal: 20, paddingBottom: 20 },
  avatar: { width: 112, height: 112, borderRadius: 56, borderWidth: 3 },
  avatarFallback: { alignItems: "center", justifyContent: "center" },
  name: { marginTop: spacing.lg, marginBottom: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chipsCenter: { justifyContent: "center" },
  specChip: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: radii.pill },
  classChip: { borderWidth: 1, borderColor: "transparent" },
  section: { paddingHorizontal: 20, paddingBottom: spacing.xl, gap: 10 },
  bodyText: { lineHeight: 26 },
  bullets: { gap: 6 },
  bulletRow: { flexDirection: "row", gap: spacing.sm },
  flex: { flex: 1 },
  centerLink: { alignSelf: "flex-start", marginTop: spacing.sm },
  review: { padding: 14, borderRadius: radii.md, backgroundColor: colors.warmCream, borderWidth: 1, borderColor: colors.hairline, gap: 6 },
});
