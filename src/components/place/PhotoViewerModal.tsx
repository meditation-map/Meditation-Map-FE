import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import PhotoCarousel from "@/components/place/PhotoCarousel";
import AppText from "@/components/ui/AppText";
import { colors } from "@/theme";

type Props = {
  urls: string[];
  initialIndex: number;
  onClose: () => void;
};

/** 사진 크게 보기 (웹 ProgramPhotoExpandOverlay 대응) — 검은 배경 전체 화면, 좌우로 넘김 */
export default function PhotoViewerModal({ urls, initialIndex, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent supportedOrientations={["portrait"]}>
      <View style={styles.root}>
        <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
          <AppText variant="body2" color={colors.white}>
            {urls.length > 1 ? `${index + 1} / ${urls.length}` : ""}
          </AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={10} onPress={onClose} style={styles.close}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={2}>
              <Path d="M18 6L6 18M6 6l12 12" />
            </Svg>
          </Pressable>
        </View>
        <PhotoCarousel
          urls={urls}
          initialIndex={initialIndex}
          fit="contain"
          style={[styles.stage, { marginBottom: insets.bottom + 16 }]}
          onIndexChange={setIndex}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 8 },
  close: { padding: 6 },
  stage: { flex: 1 },
});
