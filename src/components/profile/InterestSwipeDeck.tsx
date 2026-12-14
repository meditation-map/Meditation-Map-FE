import { Image } from "expo-image";
import { useCallback, useMemo, useState } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import AppText from "@/components/ui/AppText";
import { decideSwipe, gradientFor, resistedDrag, toggleLike } from "@/components/profile/interestDeckRules";
import type { InterestDto } from "@/services/meditation/repositories/catalogRepository";
import { colors, radii, shadow } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  interests: InterestDto[];
  selected: string[];
  onChange: (next: string[]) => void;
};

/** 사진이 없을 때 깔리는 이름별 그라데이션 */
function CardBackground({ seed }: { seed: string }) {
  const [from, to] = gradientFor(seed);
  const id = `g-${seed.length}-${from.slice(1)}`;
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.6" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * 관심사 카드 덱 (웹 InterestSwipeDeck 대응).
 * - 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전
 * - 하트를 누르면 고른 뒤 다음 장으로
 * - 카드를 누르면 설명이 펼쳐진다
 * 웹의 나가는/들어오는 카드 동시 애니메이션은 단순화해, 끌던 카드가 제자리로 돌아오거나 바뀐다.
 */
export default function InterestSwipeDeck({ interests, selected, onChange }: Props) {
  const accent = useAccent();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [dragX] = useState(() => new Animated.Value(0));

  const total = interests.length;
  const safeIndex = Math.min(index, Math.max(0, total - 1));
  const current = interests[safeIndex];
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < total - 1;

  const go = useCallback(
    (direction: "prev" | "next") => {
      const next = direction === "next" ? safeIndex + 1 : safeIndex - 1;
      if (next < 0 || next >= total) return;
      setIndex(next);
      setFlipped(false);
      // 새 카드가 넘어온 쪽에서 살짝 들어오게
      dragX.setValue(direction === "next" ? 60 : -60);
      Animated.spring(dragX, { toValue: 0, useNativeDriver: true, bounciness: 4 }).start();
    },
    [dragX, safeIndex, total]
  );

  // 끄는 동안에는 상태가 바뀌지 않으므로, 카드가 바뀔 때만 새로 만든다
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy),
        // 세로 스크롤에 끌기를 뺏기지 않게
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          dragX.setValue(resistedDrag(g.dx, hasPrev, hasNext));
        },
        onPanResponderRelease: (_, g) => {
          const outcome = decideSwipe(g.dx, true, hasPrev, hasNext);
          if (outcome === "prev" || outcome === "next") {
            Animated.timing(dragX, {
              toValue: outcome === "next" ? -400 : 400,
              duration: 180,
              useNativeDriver: true,
            }).start(() => go(outcome));
            return;
          }
          Animated.spring(dragX, { toValue: 0, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(dragX, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [dragX, go, hasPrev, hasNext]
  );

  if (total === 0 || !current) {
    return (
      <AppText variant="body2" color={colors.text700} style={styles.empty}>
        표시할 관심사가 없습니다. 건너뛰고 나중에 프로필에서 고를 수 있어요.
      </AppText>
    );
  }

  const liked = selected.includes(current.name);
  const rotate = dragX.interpolate({ inputRange: [-240, 0, 240], outputRange: ["-10deg", "0deg", "10deg"] });

  const onHeart = () => {
    const r = toggleLike(selected, current.name, hasNext);
    onChange(r.selected);
    if (r.advance) go("next");
  };

  return (
    <View style={styles.root}>
      <View style={styles.deck}>
        {hasNext ? <View style={[styles.ghost, { backgroundColor: accent.p100 }]} /> : null}
        <Animated.View
          {...pan.panHandlers}
          style={[styles.card, { backgroundColor: accent.p700, transform: [{ translateX: dragX }, { rotate }] }]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityRole="button"
            accessibilityLabel={`${current.name} 설명 ${flipped ? "접기" : "보기"}`}
            onPress={() => setFlipped((v) => !v)}
          >
            <CardBackground seed={current.name} />
            {current.imageUrl ? (
              <Image source={{ uri: current.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : null}
            <View style={styles.shade} />
            {liked ? (
              <View style={[styles.likedBadge, { backgroundColor: accent.p600 }]}>
                <AppText variant="caption" color={colors.white} style={{ fontWeight: "700" }}>
                  선택됨
                </AppText>
              </View>
            ) : null}
            <View style={styles.body}>
              <AppText variant="h3" color={colors.white}>
                {current.name}
              </AppText>
              {current.description ? (
                flipped ? (
                  <AppText variant="body2" color={colors.white} style={styles.desc}>
                    {current.description}
                  </AppText>
                ) : (
                  <AppText variant="caption" color="rgba(255,255,255,0.8)">
                    눌러서 설명 보기
                  </AppText>
                )
              ) : null}
            </View>
          </Pressable>
        </Animated.View>

        <View style={styles.counter} pointerEvents="none">
          <AppText variant="caption" color={colors.white} style={{ fontWeight: "700" }}>
            {safeIndex + 1}/{total}
            {selected.length > 0 ? ` · ${selected.length}개 선택` : ""}
          </AppText>
        </View>

        {hasPrev ? (
          <Pressable accessibilityRole="button" accessibilityLabel="이전 관심사" onPress={() => go("prev")} style={[styles.edge, styles.edgeLeft]}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="m15 18-6-6 6-6" />
            </Svg>
          </Pressable>
        ) : null}
        {hasNext ? (
          <Pressable accessibilityRole="button" accessibilityLabel="다음 관심사" onPress={() => go("next")} style={[styles.edge, styles.edgeRight]}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="m9 18 6-6-6-6" />
            </Svg>
          </Pressable>
        ) : null}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={liked ? `${current.name} 선택 해제` : `${current.name} 선택`}
        accessibilityState={{ selected: liked }}
        onPress={onHeart}
        style={({ pressed }) => [
          styles.heart,
          { borderColor: accent.p200 },
          liked && { backgroundColor: accent.p600, borderColor: accent.p600 },
          pressed && { transform: [{ scale: 0.94 }] },
        ]}
      >
        <Svg
          width={28}
          height={28}
          viewBox="0 0 24 24"
          fill={liked ? colors.white : "none"}
          stroke={liked ? colors.white : accent.p600}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1l8.8 8.8 8.8-8.8a5 5 0 0 0 0-7.1z" />
        </Svg>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: "center", gap: 16 },
  empty: { textAlign: "center", paddingVertical: 32 },
  deck: { width: "100%", aspectRatio: 0.78, maxHeight: 440 },
  ghost: {
    position: "absolute",
    top: 10,
    left: 14,
    right: 14,
    bottom: -8,
    borderRadius: 24,
  },
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: 24,
    overflow: "hidden",
    ...shadow.soft,
  },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.22)" },
  body: { position: "absolute", left: 20, right: 20, bottom: 22, gap: 8 },
  desc: { lineHeight: 21 },
  likedBadge: {
    position: "absolute",
    top: 16,
    right: 16,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
  },
  counter: {
    position: "absolute",
    top: 16,
    left: 16,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  edge: {
    position: "absolute",
    top: "50%",
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  edgeLeft: { left: 10 },
  edgeRight: { right: 10 },
  heart: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
    borderWidth: 1,
    ...shadow.soft,
  },
});
