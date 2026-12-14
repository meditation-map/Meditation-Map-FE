import { StyleSheet, View } from "react-native";
import AppText from "@/components/ui/AppText";
import Chip from "@/components/ui/Chip";
import { KOREA_REGIONS } from "@/data/koreaRegions";
import { colors, spacing } from "@/theme";

type Props = {
  selectedIds: string[];
  onToggle: (regionId: string) => void;
  /** 아래 안내 문구 */
  hint?: string;
};

/**
 * 시·도 선택. 웹은 대한민국 SVG 지도(RegionMap)를 눌렀지만, 앱 기반에 지도 컴포넌트가 없어
 * 17개 시·도 칩으로 고른다. 선택된 칩을 다시 누르면 해제된다 (웹과 같은 동작).
 */
export default function RegionPicker({ selectedIds, onToggle, hint }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.chips}>
        {KOREA_REGIONS.map((region) => (
          <Chip
            key={region.id}
            label={region.name}
            selected={selectedIds.includes(region.id)}
            onPress={() => onToggle(region.id)}
          />
        ))}
      </View>
      {hint ? (
        <AppText variant="caption" color={colors.text700}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
