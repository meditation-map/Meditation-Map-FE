import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { shortAddress } from "@/components/home/homeModel";
import { HOME_INK, HOME_INK_SOFT, type HomePalette } from "@/components/home/homeTheme";
import FavoriteButton from "@/components/meditation/FavoriteButton";
import AppText from "@/components/ui/AppText";
import { listPlaceThumbnailUrl } from "@/services/meditation/listImageUrl";
import type { MeditationPlace } from "@/services/meditation/types";

/** 인기 요가원 / 명상지 가로 카드 (시안 w-64 · rounded-3xl) */
export default function StudioCard({ place, regionName, palette }: { place: MeditationPlace; regionName: string; palette: HomePalette }) {
  const thumb = listPlaceThumbnailUrl(place.thumbnailUrl);
  const where = shortAddress(place.address, 2) || regionName;
  const tag = place.themes[0]?.replace(/^#/, "");
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${place.name} 상세 보기`}
      onPress={() => router.push({ pathname: "/place/[placeId]", params: { placeId: place.id } })}
      style={({ pressed }) => [styles.card, { borderColor: palette.border }, pressed && { transform: [{ scale: 0.98 }] }]}
    >
      <View style={styles.imageBox}>
        {thumb ? <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        <View style={styles.fav}>
          <FavoriteButton placeId={place.id} size={20} onImage />
        </View>
        {tag ? (
          <View style={[styles.tag, { backgroundColor: palette.deep }]}>
            <AppText style={styles.tagLabel} color="#fff">
              {tag}
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <View>
          <View style={styles.whereRow}>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={HOME_INK_SOFT} strokeWidth={2}>
              <Path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
            </Svg>
            <AppText style={styles.where} color={HOME_INK_SOFT} numberOfLines={1}>
              {where}
            </AppText>
          </View>
          <AppText style={styles.name} color={HOME_INK} numberOfLines={2}>
            {place.name}
          </AppText>
        </View>
        <View style={styles.footer}>
          {place.rating ? (
            <View style={styles.rating}>
              <Svg width={15} height={15} viewBox="0 0 24 24">
                <Path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" fill={palette.accent} />
              </Svg>
              <AppText style={styles.score} color={HOME_INK}>
                {place.rating}
              </AppText>
              {place.reviewCount ? (
                <AppText style={styles.reviews} color="#7D7483">
                  ({place.reviewCount})
                </AppText>
              ) : null}
            </View>
          ) : (
            <View />
          )}
          {place.externalLink ? (
            <AppText style={styles.available} color={palette.deep}>
              예약 가능
            </AppText>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 256,
    borderRadius: 24,
    borderWidth: 1,
    backgroundColor: "#fff",
    overflow: "hidden",
    shadowColor: "#2E5339",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  imageBox: { height: 160, backgroundColor: "#F5ECED" },
  fav: { position: "absolute", top: 12, right: 12 },
  tag: { position: "absolute", left: 12, bottom: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  tagLabel: { fontSize: 11, fontWeight: "700" },
  body: { padding: 16, gap: 12, flex: 1, justifyContent: "space-between" },
  whereRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 4 },
  where: { fontSize: 11, fontWeight: "600", flexShrink: 1 },
  name: { fontSize: 17, fontWeight: "600", lineHeight: 23 },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  rating: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#F5ECED", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  score: { fontSize: 12, fontWeight: "700" },
  reviews: { fontSize: 11, fontWeight: "600" },
  available: { fontSize: 12, fontWeight: "600" },
});
