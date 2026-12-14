import { Image } from "expo-image";
import { useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { colors } from "@/theme";

type Props = {
  urls: string[];
  /** 사진을 누르면 (예: 크게 보기) */
  onPressPhoto?: (index: number) => void;
  initialIndex?: number;
  /** cover: 히어로처럼 꽉 채움 · contain: 전체 화면 뷰어 */
  fit?: "cover" | "contain";
  style?: StyleProp<ViewStyle>;
  /** 점 표시 색 (어두운 배경이면 흰색) */
  dotColor?: string;
  onIndexChange?: (index: number) => void;
  photoLabel?: string;
};

/**
 * 좌우로 넘기는 사진 묶음 (웹 useProgramGalleryLoop 캐러셀 대응).
 * 웹은 무한 루프 트랙을 직접 만들었지만, 네이티브는 페이지 스크롤 + 점 내비게이션으로 충분하다.
 */
export default function PhotoCarousel({
  urls,
  onPressPhoto,
  initialIndex = 0,
  fit = "cover",
  style,
  dotColor = colors.white,
  onIndexChange,
  photoLabel = "사진",
}: Props) {
  const listRef = useRef<FlatList<string>>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(Math.min(Math.max(0, initialIndex), Math.max(0, urls.length - 1)));

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 0 && w !== width) setWidth(w);
  };

  const onMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width <= 0) return;
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) {
      setIndex(next);
      onIndexChange?.(next);
    }
  };

  const goTo = (i: number) => {
    listRef.current?.scrollToIndex({ index: i, animated: true });
    setIndex(i);
    onIndexChange?.(i);
  };

  return (
    <View style={[styles.root, style]} onLayout={onLayout}>
      {width > 0 ? (
        <FlatList
          ref={listRef}
          data={urls}
          keyExtractor={(u, i) => `${i}:${u}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={index}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onMomentumScrollEnd={onMomentumEnd}
          renderItem={({ item, index: i }) => (
            <Pressable
              accessibilityRole={onPressPhoto ? "imagebutton" : "image"}
              accessibilityLabel={`${photoLabel} ${i + 1}/${urls.length}${onPressPhoto ? " 크게 보기" : ""}`}
              disabled={!onPressPhoto}
              onPress={() => onPressPhoto?.(i)}
              style={{ width, height: "100%" }}
            >
              <Image source={{ uri: item }} style={StyleSheet.absoluteFill} contentFit={fit} transition={150} />
            </Pressable>
          )}
        />
      ) : null}
      {urls.length > 1 ? (
        <View style={styles.dots} pointerEvents="box-none">
          {urls.map((_, i) => (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`${i + 1}번째 사진으로 이동`}
              accessibilityState={{ selected: i === index }}
              hitSlop={6}
              onPress={() => goTo(i)}
              style={[
                styles.dot,
                { backgroundColor: dotColor, opacity: i === index ? 1 : 0.45 },
                i === index && styles.dotActive,
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: "hidden" },
  dots: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dotActive: { width: 18 },
});
