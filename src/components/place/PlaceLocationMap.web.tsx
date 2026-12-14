import { Linking, Pressable, StyleSheet } from "react-native";
import AppText from "@/components/ui/AppText";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  latitude: number;
  longitude: number;
  name: string;
};

/**
 * 웹 대체본 — 네이버 지도 네이티브 모듈은 웹에서 쓸 수 없어(PlacesClusterMap.web 참고)
 * 지도 자리에 네이버 지도 웹으로 가는 링크를 둔다.
 */
export default function PlaceLocationMap({ latitude, longitude, name }: Props) {
  const accent = useAccent();
  const url = `https://map.naver.com/p/search/${encodeURIComponent(name)}?c=${longitude},${latitude},16,0,0,0,dh`;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${name} 위치를 네이버 지도에서 보기`}
      onPress={() => void Linking.openURL(url)}
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.85 }]}
    >
      <AppText variant="title">{name}</AppText>
      <AppText variant="buttonMd" color={accent.p600}>
        네이버 지도에서 보기 ↗
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    height: 220,
    borderRadius: radii.lg,
    backgroundColor: colors.bg100,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.lg,
  },
});
