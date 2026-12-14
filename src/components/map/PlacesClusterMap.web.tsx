import { FlatList, Pressable, StyleSheet, View } from "react-native";
import AppText from "@/components/ui/AppText";
import type { MeditationPlace } from "@/services/meditation/types";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  places: MeditationPlace[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  onTapMap?: () => void;
  fitKey: string;
  controlsBottom?: number;
};

/**
 * 웹 대체본 — @mj-studio/react-native-naver-map 은 iOS/Android 네이티브 전용이라
 * 웹(정적 렌더 포함)에서 불러오면 TurboModuleRegistry 가 없어 터진다.
 * 지도 대신 장소 목록을 보여 주고, 누르면 네이티브와 같이 onSelectPlace 로 피크 카드를 연다.
 */
export default function PlacesClusterMap({ places, selectedPlaceId, onSelectPlace, controlsBottom = 20 }: Props) {
  const accent = useAccent();

  return (
    <View style={styles.root}>
      <FlatList
        data={places}
        keyExtractor={(p) => p.id}
        contentContainerStyle={[styles.list, { paddingBottom: controlsBottom + 180 }]}
        ListHeaderComponent={
          <AppText variant="caption" color={colors.text700} style={styles.notice}>
            지도는 앱에서 볼 수 있어요. 웹에서는 목록으로 보여 드려요.
          </AppText>
        }
        renderItem={({ item }) => {
          const selected = item.id === selectedPlaceId;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelectPlace(item.id)}
              style={({ pressed }) => [
                styles.item,
                selected && { borderColor: accent.p600 },
                pressed && { opacity: 0.85 },
              ]}
            >
              <AppText variant="buttonMd" color={selected ? accent.p700 : colors.text900}>
                {item.name}
              </AppText>
              {!!item.address && (
                <AppText variant="caption" color={colors.text700} numberOfLines={1}>
                  {item.address}
                </AppText>
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg50 },
  list: { paddingHorizontal: spacing.lg, paddingTop: 200, gap: spacing.sm },
  notice: { marginBottom: spacing.sm },
  item: {
    gap: 2,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.hairline,
    backgroundColor: colors.white,
  },
});
