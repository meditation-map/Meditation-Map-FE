import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import type { HomePalette } from "@/components/home/homeTheme";
import AppText from "@/components/ui/AppText";

export type HeroSlide = {
  key: string;
  imageUrl: string | null;
  title: string;
  subtitle?: string | null;
  badge?: string | null;
  subBadge?: string | null;
  onPress?: () => void;
};

const HEIGHT = 176;
const AUTO_MS = 4500;

/** 상단 배너 캐러셀 — 손으로 넘기거나 4.5초마다 자동으로 넘어간다 (시안 hero-carousel) */
export default function HeroCarousel({ slides, palette }: { slides: HeroSlide[]; palette: HomePalette }) {
  const { width } = useWindowDimensions();
  const ref = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const count = slides.length;
  const current = Math.min(index, Math.max(count - 1, 0));

  const go = (i: number) => {
    const next = (i + count) % count;
    ref.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  };

  useEffect(() => {
    if (count < 2 || dragging) return;
    const t = setTimeout(() => {
      const next = (current + 1) % count;
      ref.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next);
    }, AUTO_MS);
    return () => clearTimeout(t);
  }, [current, count, dragging, width]);

  if (!count) return null;

  return (
    <View style={{ height: HEIGHT }}>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setDragging(true)}
        onMomentumScrollEnd={(e) => {
          setDragging(false);
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
      >
        {slides.map((s) => (
          <Pressable key={s.key} accessibilityRole="button" accessibilityLabel={s.title} onPress={s.onPress} style={{ width, height: HEIGHT }}>
            {s.imageUrl ? <Image source={{ uri: s.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
            <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
              <Defs>
                <LinearGradient id={`hero-${s.key}`} x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor={palette.heroFrom} />
                  <Stop offset="0.5" stopColor={palette.heroVia} />
                  <Stop offset="1" stopColor="#000" stopOpacity={0} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill={s.imageUrl ? `url(#hero-${s.key})` : palette.deep} />
            </Svg>
            <View style={styles.copy}>
              {s.badge || s.subBadge ? (
                <View style={styles.badges}>
                  {s.badge ? (
                    <View style={[styles.badge, { backgroundColor: palette.soft }]}>
                      <AppText style={styles.badgeLabel} color={palette.deep}>
                        {s.badge}
                      </AppText>
                    </View>
                  ) : null}
                  {s.subBadge ? (
                    <View style={[styles.badge, styles.glass]}>
                      <AppText style={[styles.badgeLabel, styles.thin]} color={palette.soft}>
                        {s.subBadge}
                      </AppText>
                    </View>
                  ) : null}
                </View>
              ) : null}
              <AppText style={styles.title} color="#fff" numberOfLines={2}>
                {s.title}
              </AppText>
              {s.subtitle ? (
                <AppText style={styles.subtitle} color="rgba(255,255,255,0.85)" numberOfLines={1}>
                  {s.subtitle}
                </AppText>
              ) : null}
            </View>
          </Pressable>
        ))}
      </ScrollView>

      {count > 1 ? (
        <View style={styles.controls} pointerEvents="box-none">
          <View style={styles.pill}>
            <AppText style={styles.counter} color="#fff">
              {current + 1}
            </AppText>
            <AppText style={styles.counter} color="#CEC3D3">
              {" "}/ {count}
            </AppText>
          </View>
          <View style={[styles.pill, styles.arrows]}>
            <Pressable accessibilityRole="button" accessibilityLabel="이전 배너 보기" hitSlop={6} onPress={() => go(current - 1)} style={styles.arrow}>
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" fill="#fff" />
              </Svg>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="다음 배너 보기" hitSlop={6} onPress={() => go(current + 1)} style={styles.arrow}>
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill="#fff" />
              </Svg>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  copy: { position: "absolute", left: 20, right: 90, top: 0, bottom: 0, justifyContent: "center", gap: 2 },
  badges: { flexDirection: "row", gap: 6, marginBottom: 6 },
  badge: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999 },
  glass: { backgroundColor: "rgba(255,255,255,0.2)" },
  badgeLabel: { fontSize: 11, fontWeight: "700" },
  thin: { fontWeight: "500" },
  title: { fontSize: 20, fontWeight: "700", lineHeight: 26 },
  subtitle: { fontSize: 13, marginTop: 2 },
  controls: { position: "absolute", right: 20, bottom: 12, flexDirection: "row", alignItems: "center", gap: 6 },
  pill: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, height: 24, borderRadius: 12, backgroundColor: "rgba(30,27,28,0.6)" },
  arrows: { paddingHorizontal: 2 },
  arrow: { width: 24, height: 24, alignItems: "center", justifyContent: "center" },
  counter: { fontSize: 11, fontWeight: "600" },
});
