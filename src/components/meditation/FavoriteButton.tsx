import { Pressable, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useFavoritesStore } from "@/stores/favoritesStore";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

const HEART_PATH =
  "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z";

type Props = {
  placeId: string;
  size?: number;
  /** 사진 위에 올릴 때 흰 원 배경 */
  onImage?: boolean;
};

/** 찜 토글 (웹 FavoriteButton 대응). 부모 카드의 onPress 로 이벤트가 새지 않는다 — RN Pressable 은 버블링 없음 */
export default function FavoriteButton({ placeId, size = 22, onImage }: Props) {
  const active = useFavoritesStore((s) => s.favorites.includes(placeId));
  const toggle = useFavoritesStore((s) => s.toggleFavorite);
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={active ? "찜 해제" : "찜하기"}
      accessibilityState={{ selected: active }}
      hitSlop={10}
      onPress={() => toggle(placeId)}
      style={({ pressed }) => [styles.btn, onImage && styles.onImage, pressed && { transform: [{ scale: 0.92 }] }]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d={HEART_PATH}
          fill={active ? accent.p600 : "none"}
          stroke={active ? accent.p600 : colors.warmGray}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { padding: 4, alignItems: "center", justifyContent: "center" },
  onImage: { backgroundColor: "rgba(255,255,255,0.92)", borderRadius: 999, padding: 8 },
});
