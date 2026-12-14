import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { formatWon, plainSummary, shortAddress, type ProgramHighlight } from "@/components/home/homeModel";
import { HOME_INK, HOME_INK_SOFT, type HomePalette } from "@/components/home/homeTheme";
import AppText from "@/components/ui/AppText";

/** 추천 클래스 & 프로그램 세로 카드 (시안 · 가격 + 예약 신청하기) */
export default function ProgramCard({ item, palette }: { item: ProgramHighlight; palette: HomePalette }) {
  const { program } = item;
  const openPlace = () => router.push({ pathname: "/place/[placeId]", params: { placeId: item.placeId } });
  const meta = [shortAddress(item.address, 3) || item.placeName, ...(program.highlights ?? [])].filter(Boolean);
  const summary = plainSummary(program.bodyFromVenue);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${program.title} 자세히 보기`} onPress={openPlace} style={[styles.card, { borderColor: palette.border }]}>
      <View style={styles.imageBox}>
        {program.imageUrl ? <Image source={{ uri: program.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        <View style={styles.badges}>
          <View style={[styles.badge, { backgroundColor: palette.deep }]}>
            <AppText style={styles.badgeLabel} color="#fff">
              {palette.exclusiveBadge}
            </AppText>
          </View>
          {program.kind === "event" ? (
            <View style={[styles.badge, styles.eventBadge]}>
              <AppText style={styles.badgeLabel} color="#BA1A1A">
                행사
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.body}>
        {meta.length ? (
          <AppText style={styles.meta} color={HOME_INK_SOFT} numberOfLines={1}>
            {meta.join("  ·  ")}
          </AppText>
        ) : null}
        <AppText style={styles.title} color={HOME_INK} numberOfLines={2}>
          {program.title}
        </AppText>
        {summary ? (
          <AppText style={styles.summary} color={HOME_INK_SOFT} numberOfLines={2}>
            {summary}
          </AppText>
        ) : null}
        <View style={styles.footer}>
          {program.price != null ? (
            <View style={styles.priceRow}>
              <AppText style={styles.price} color={HOME_INK}>
                {formatWon(program.price)}
              </AppText>
              <AppText style={styles.won} color={HOME_INK_SOFT}>
                원
              </AppText>
            </View>
          ) : (
            <AppText style={styles.ask} color={HOME_INK_SOFT}>
              가격 문의
            </AppText>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={openPlace}
            style={({ pressed }) => [styles.cta, { backgroundColor: palette.cta }, pressed && { transform: [{ scale: 0.97 }] }]}
          >
            <AppText style={styles.ctaLabel} color="#fff">
              예약 신청하기
            </AppText>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, borderRadius: 24, borderWidth: 1, backgroundColor: "#fff", overflow: "hidden" },
  imageBox: { height: 176, backgroundColor: "#F5ECED" },
  badges: { position: "absolute", top: 12, left: 12, flexDirection: "row", gap: 6 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  eventBadge: { backgroundColor: "#FFDAD6" },
  badgeLabel: { fontSize: 11, fontWeight: "700" },
  body: { padding: 18, gap: 8 },
  meta: { fontSize: 12 },
  title: { fontSize: 18, fontWeight: "700", lineHeight: 25 },
  summary: { fontSize: 13, lineHeight: 20 },
  footer: { marginTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 2 },
  price: { fontSize: 24, fontWeight: "700" },
  won: { fontSize: 13 },
  ask: { fontSize: 14, fontWeight: "600" },
  cta: { paddingHorizontal: 18, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  ctaLabel: { fontSize: 14, fontWeight: "700" },
});
