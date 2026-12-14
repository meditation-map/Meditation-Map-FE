import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";
import FavoriteButton from "@/components/meditation/FavoriteButton";
import { peekRatingLine, peekSubline } from "@/components/map/peekCardModel";
import AppText from "@/components/ui/AppText";
import Markdown from "@/components/ui/Markdown";
import { peekPlaceThumbnailUrl } from "@/services/meditation/listImageUrl";
import { getRegionById } from "@/services/meditation/meditationService";
import type { MeditationPlace } from "@/services/meditation/types";
import { colors, radii } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  place: MeditationPlace;
  onOpenDetail: () => void;
  onClose: () => void;
  /** 화면 하단에서 띄울 거리 (탭 바·안전 영역 위) */
  bottom: number;
};

/** 웹 MapPlacePeekCard 대응 — 지도 마커를 누르면 하단에 뜨는 요약 카드. 누르면 상세로 이동 */
export default function MapPlacePeekCard({ place, onOpenDetail, onClose, bottom }: Props) {
  const region = getRegionById(place.regionId);
  const subline = peekSubline(place, region?.name);
  const ratingLine = peekRatingLine(place);
  const thumb = peekPlaceThumbnailUrl(place.thumbnailUrl);
  const accent = useAccent();

  return (
    <View style={[styles.wrap, { bottom }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} hitSlop={8} style={styles.close}>
        <AppText variant="caption" color={colors.text700}>
          닫기
        </AppText>
      </Pressable>
      {/* 찜 버튼은 카드 버튼 밖 형제로 둔다 — 웹에서 <button> 안에 <button> 이 들어가면 hydration 오류 */}
      <View style={styles.cardBox}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${place.name} 상세 페이지로 이동`}
          onPress={onOpenDetail}
          style={({ pressed }) => [
            styles.card,
            { borderColor: accent.p100, shadowColor: accent.p600 },
            pressed && { opacity: 0.92 },
          ]}
        >
          <View style={styles.thumb}>
            {thumb ? <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
          </View>
          <View style={styles.body}>
            <AppText variant="body1" style={styles.title} numberOfLines={2}>
              {place.name}
            </AppText>
            {ratingLine ? (
              <AppText variant="caption" color={colors.text700} style={styles.rating}>
                {ratingLine}
              </AppText>
            ) : null}
            {subline ? (
              <AppText variant="caption" color={colors.text700} numberOfLines={1}>
                {subline}
              </AppText>
            ) : null}
            <View style={styles.desc}>
              <Markdown compact>{place.shortDescription}</Markdown>
            </View>
            <AppText variant="caption" color={accent.p600} style={styles.hint}>
              탭하여 상세 보기 →
            </AppText>
          </View>
        </Pressable>
        <View style={styles.fav}>
          <FavoriteButton placeId={place.id} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 12, right: 12, alignItems: "center" },
  cardBox: { width: "100%", maxWidth: 440 },
  card: {
    flexDirection: "row",
    gap: 14,
    width: "100%",
    padding: 14,
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: 1,
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  thumb: { width: 92, height: 92, borderRadius: radii.md, overflow: "hidden", backgroundColor: colors.bg100 },
  body: { flex: 1, minWidth: 0, gap: 4, paddingRight: 28 },
  title: { fontWeight: "700" },
  rating: { fontWeight: "600" },
  desc: { maxHeight: 40, overflow: "hidden" },
  hint: { marginTop: "auto", paddingTop: 4, fontWeight: "600" },
  // 카드(elevation 6) 의 형제라 Android 에서 카드 아래로 깔리지 않게 더 높인다
  fav: { position: "absolute", top: 8, right: 8, zIndex: 1, elevation: 7 },
  close: {
    marginBottom: 6,
    alignSelf: "flex-end",
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: "rgba(255,255,255,0.92)",
  },
});
