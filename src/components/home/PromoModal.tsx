import { Image } from "expo-image";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import type { HomePalette } from "@/components/home/homeTheme";
import { HOME_INK, HOME_INK_SOFT } from "@/components/home/homeTheme";
import AppText from "@/components/ui/AppText";
import type { Promotion } from "@/services/home/homeApi";

type Props = {
  promo: Promotion | null;
  palette: HomePalette;
  onClose: (hideToday: boolean) => void;
  onAction: (promo: Promotion) => void;
};

/** 광고 모달 (시안 stitch …3 메인) — 관리자가 promotions 에 popup 을 활성화했을 때만 뜬다 */
export default function PromoModal({ promo, palette, onClose, onAction }: Props) {
  const [hide, setHide] = useState(false);
  if (!promo) return null;
  const close = () => {
    onClose(hide);
    setHide(false);
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          {promo.imageUrl ? (
            <View style={styles.imageBox}>
              <Image source={{ uri: promo.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
              {promo.badge ? (
                <View style={[styles.badge, { backgroundColor: palette.soft }]}>
                  <AppText style={styles.badgeLabel} color={palette.deep}>
                    {promo.badge}
                  </AppText>
                </View>
              ) : null}
            </View>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={8} onPress={close} style={styles.x}>
            <Svg width={18} height={18} viewBox="0 0 24 24" stroke="#fff" strokeWidth={2.6} strokeLinecap="round">
              <Path d="M6 6l12 12M18 6L6 18" />
            </Svg>
          </Pressable>

          <View style={styles.body}>
            <AppText style={styles.title} color={HOME_INK}>
              {promo.title}
              {promo.highlight ? (
                <AppText style={styles.title} color={palette.deep}>
                  {"\n"}
                  {promo.highlight}
                </AppText>
              ) : null}
            </AppText>
            {promo.body ? (
              <AppText style={styles.text} color={HOME_INK_SOFT}>
                {promo.body}
              </AppText>
            ) : null}
            {promo.periodLabel ? (
              <View style={[styles.period, { backgroundColor: palette.soft }]}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={palette.deep} strokeWidth={2}>
                  <Rect x={4} y={5} width={16} height={15} rx={2} />
                  <Path d="M8 3v4M16 3v4M4 10h16M9 15l2 2 4-4" strokeLinecap="round" />
                </Svg>
                <AppText style={styles.periodLabel} color={palette.deep}>
                  {promo.periodLabel}
                </AppText>
              </View>
            ) : null}
            {promo.linkUrl ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => onAction(promo)}
                style={({ pressed }) => [styles.cta, { backgroundColor: palette.accent }, pressed && { transform: [{ scale: 0.98 }] }]}
              >
                <AppText style={styles.ctaLabel} color="#fff">
                  {promo.ctaLabel || "자세히 보기"}
                </AppText>
                <Svg width={18} height={18} viewBox="0 0 24 24">
                  <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" fill="#fff" />
                </Svg>
              </Pressable>
            ) : null}
            <View style={styles.footer}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: hide }}
                onPress={() => setHide((v) => !v)}
                hitSlop={6}
                style={styles.check}
              >
                <View style={[styles.box, hide && { backgroundColor: palette.deep, borderColor: palette.deep }]}>
                  {hide ? (
                    <Svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3.2}>
                      <Path d="M5 12l5 5L20 7" />
                    </Svg>
                  ) : null}
                </View>
                <AppText style={styles.footLabel} color={HOME_INK_SOFT}>
                  오늘 하루 보지 않기
                </AppText>
              </Pressable>
              <Pressable accessibilityRole="button" hitSlop={8} onPress={close}>
                <AppText style={[styles.footLabel, styles.closeLabel]} color={HOME_INK}>
                  닫기
                </AppText>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "center", padding: 20 },
  card: { borderRadius: 28, backgroundColor: "#fff", overflow: "hidden" },
  imageBox: { height: 180, backgroundColor: "#F5ECED" },
  badge: { position: "absolute", left: 16, bottom: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeLabel: { fontSize: 12, fontWeight: "700" },
  x: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(30,27,28,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: { padding: 22, gap: 12 },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 27 },
  text: { fontSize: 14, lineHeight: 21 },
  period: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999 },
  periodLabel: { fontSize: 13, fontWeight: "500" },
  cta: { height: 52, borderRadius: 26, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 4 },
  ctaLabel: { fontSize: 16, fontWeight: "700" },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4, paddingTop: 2 },
  check: { flexDirection: "row", alignItems: "center", gap: 8 },
  box: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: "#7D7483", alignItems: "center", justifyContent: "center" },
  footLabel: { fontSize: 13 },
  closeLabel: { fontWeight: "600" },
});
