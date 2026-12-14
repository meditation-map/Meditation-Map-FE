import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { LotusIcon, YogaIcon } from "@/components/home/HomeHeader";
import type { HomeMode } from "@/components/home/homeModel";
import { HOME_INK, HOME_INK_SOFT, type HomePalette } from "@/components/home/homeTheme";
import AppText from "@/components/ui/AppText";

type Props = {
  mode: HomeMode;
  themes: string[];
  selected: string | null;
  onSelect: (theme: string | null) => void;
  palette: HomePalette;
};

/** THEMES 취향별 테마 칩 — 이 모드 장소들에 많이 붙은 테마 (다시 누르면 해제) */
export default function ThemeChips({ mode, themes, selected, onSelect, palette }: Props) {
  if (!themes.length) return null;
  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        <AppText style={styles.eyebrow} color={palette.accent}>
          THEMES
        </AppText>
        <AppText style={styles.hint} color={HOME_INK_SOFT}>
          취향별 테마
        </AppText>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {themes.map((t) => {
          const on = t === selected;
          const color = on ? "#fff" : HOME_INK_SOFT;
          return (
            <Pressable
              key={t}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => onSelect(on ? null : t)}
              style={({ pressed }) => [styles.chip, on ? { backgroundColor: palette.deep } : styles.chipOff, pressed && { transform: [{ scale: 0.95 }] }]}
            >
              {mode === "yoga" ? <YogaIcon color={color} size={17} /> : <LotusIcon color={color} size={17} />}
              <AppText style={styles.label} color={on ? "#fff" : HOME_INK}>
                {t}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  head: { paddingHorizontal: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  hint: { fontSize: 11, fontWeight: "500" },
  row: { gap: 10, paddingHorizontal: 20, paddingVertical: 4 },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: "row", alignItems: "center", gap: 6 },
  chipOff: { backgroundColor: "#EFE6E7" },
  label: { fontSize: 13, fontWeight: "500" },
});
