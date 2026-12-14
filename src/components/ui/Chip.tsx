import { Pressable, StyleSheet } from "react-native";
import AppText from "@/components/ui/AppText";
import { colors, radii } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** 누를 수 없는 표시용 태그 */
  readOnly?: boolean;
};

export default function Chip({ label, selected = false, onPress, readOnly }: Props) {
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole={readOnly ? "text" : "button"}
      accessibilityState={readOnly ? undefined : { selected }}
      onPress={readOnly ? undefined : onPress}
      style={({ pressed }) => [
        styles.chip,
        selected
          ? { backgroundColor: accent.p600, borderColor: accent.p600 }
          : { backgroundColor: accent.p50, borderColor: accent.p100 },
        pressed && !readOnly && { opacity: 0.8 },
      ]}
    >
      <AppText variant="caption" color={selected ? colors.white : accent.p600}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
});
