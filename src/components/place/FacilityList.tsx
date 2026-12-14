import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import FacilityIcon from "@/components/place/FacilityIcon";
import AppText from "@/components/ui/AppText";
import { facilityLabel } from "@/data/facilities";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  facilities: string[];
  /** 접었을 때 보여줄 개수. 2열 배치라 기본 4개면 두 줄이 된다 */
  collapsedCount?: number;
};

/** 웹 FacilityList 대응 — 2열 아이콘 목록, 두 줄을 넘으면 "더보기" */
export default function FacilityList({ facilities, collapsedCount = 4 }: Props) {
  const [open, setOpen] = useState(false);
  const accent = useAccent();
  if (facilities.length === 0) return null;

  const hidden = facilities.length - collapsedCount;
  const visible = open ? facilities : facilities.slice(0, collapsedCount);

  return (
    <View>
      <View style={styles.grid}>
        {visible.map((item) => (
          <View key={item} style={styles.item}>
            <View style={[styles.iconCircle, { borderColor: accent.p100 }]}>
              <FacilityIcon name={item} />
            </View>
            <AppText variant="body2" numberOfLines={1} style={styles.label}>
              {facilityLabel(item)}
            </AppText>
          </View>
        ))}
      </View>
      {hidden > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen((v) => !v)}
          style={styles.toggle}
        >
          <AppText variant="caption" color={colors.text700}>
            {open ? "접기" : `더보기 ${hidden}개`}
          </AppText>
          <Svg
            width={16}
            height={16}
            viewBox="0 0 24 24"
            fill="none"
            stroke={colors.text700}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}
          >
            <Path d="m6 9 6 6 6-6" />
          </Svg>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 14 },
  item: { width: "50%", flexDirection: "row", alignItems: "center", gap: 10, paddingRight: 10 },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { flex: 1 },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 14, paddingVertical: 8 },
});
