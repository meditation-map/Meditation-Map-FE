import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import AppText from "@/components/ui/AppText";
import FavoriteButton from "@/components/meditation/FavoriteButton";
import { listPlaceThumbnailUrl } from "@/services/meditation/listImageUrl";
import { getRegionById } from "@/services/meditation/meditationService";
import type { MeditationPlace } from "@/services/meditation/types";
import { colors, radii, shadow } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = { place: MeditationPlace };

/** 장소 목록 카드 (웹 PlaceListItem 대응) — 썸네일 · 이름 · 지역 · 해시태그 4개 · 찜 */
export default function PlaceListItem({ place }: Props) {
  const region = getRegionById(place.regionId);
  const thumb = listPlaceThumbnailUrl(place.thumbnailUrl);
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${place.name} 상세 보기`}
      onPress={() => router.push({ pathname: "/place/[placeId]", params: { placeId: place.id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
    >
      <View style={[styles.thumb, { backgroundColor: accent.p50 }]}>
        {thumb ? (
          <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityLabel={`${place.name} 썸네일`} />
        ) : null}
      </View>
      <View style={styles.body}>
        <AppText variant="title" numberOfLines={1}>
          {place.name}
        </AppText>
        <View style={styles.location}>
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.warmGray} strokeWidth={2}>
            <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <Circle cx={12} cy={10} r={3} />
          </Svg>
          <AppText variant="caption" color={colors.warmGray}>
            {region?.name ?? place.regionId}
          </AppText>
        </View>
        <View style={styles.tagRow}>
          <View style={styles.tags}>
            {place.hashtags.slice(0, 4).map((tag) => (
              <AppText key={tag} variant="caption" color={accent.p500}>
                #{tag}
              </AppText>
            ))}
          </View>
          <FavoriteButton placeId={place.id} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.hairline,
    ...shadow.soft,
    shadowOpacity: 0.06,
  },
  thumb: { width: "100%", aspectRatio: 16 / 9 },
  body: { padding: 14, gap: 6 },
  location: { flexDirection: "row", alignItems: "center", gap: 4 },
  tagRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, flex: 1 },
});
