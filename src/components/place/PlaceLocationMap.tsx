import { NaverMapMarkerOverlay, NaverMapView } from "@mj-studio/react-native-naver-map";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { colors, radii } from "@/theme";

type Props = {
  latitude: number;
  longitude: number;
  name: string;
};

/**
 * 상세 화면 "위치" 지도 (웹 #naver-map 대응). 저장 좌표에 마커 하나.
 * 상세 화면 스크롤과 겹치지 않도록 끌기·회전·기울이기는 끄고 확대/축소만 둔다.
 */
export default function PlaceLocationMap({ latitude, longitude, name }: Props) {
  // 준비 전 마커 추가는 Android 에서 비동기로 밀려 제거 시 크래시가 난다 — PlacesClusterMap 주석 참고
  const [ready, setReady] = useState(false);
  return (
    <View style={styles.wrap}>
      <NaverMapView
        style={StyleSheet.absoluteFill}
        accessibilityLabel={`${name} 위치 지도`}
        initialCamera={{ latitude, longitude, zoom: 16 }}
        locale="ko"
        isScrollGesturesEnabled={false}
        isRotateGesturesEnabled={false}
        isTiltGesturesEnabled={false}
        isShowZoomControls={false}
        isShowLocationButton={false}
        isShowScaleBar={false}
        onInitialized={() => setReady(true)}
      >
        {ready && <NaverMapMarkerOverlay latitude={latitude} longitude={longitude} caption={{ text: name, textSize: 12 }} />}
      </NaverMapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 220, borderRadius: radii.lg, overflow: "hidden", backgroundColor: colors.bg100 },
});
