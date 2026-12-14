/**
 * jest 전용 네이버 지도 가짜. 네이티브 지도는 dev build 에서만 돌아서 jest 에서는 그릴 수 없다.
 * 지도는 View, 마커는 캡션 글자를 가진 Text(누르면 onTap)로 그린다.
 *   jest.mock("@mj-studio/react-native-naver-map", () => jest.requireActual("@/components/map/__testutils__/naverMapMock"));
 */
import { forwardRef, useEffect, useImperativeHandle, type ReactNode, type Ref } from "react";
import { Text, View } from "react-native";

type MapProps = { children?: ReactNode; onInitialized?: () => void };

export const NaverMapView = forwardRef(function NaverMapView(
  { children, onInitialized }: MapProps,
  ref: Ref<unknown>
) {
  useImperativeHandle(ref, () => ({ animateRegionTo: () => undefined, animateCameraTo: () => undefined }));
  useEffect(() => {
    onInitialized?.();
    // 마운트 때 한 번만 (실제 SDK 의 초기화 콜백과 같게)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <View testID="naver-map">{children}</View>;
});

export function NaverMapMarkerOverlay({ caption, onTap }: { caption?: { text: string }; onTap?: () => void }) {
  if (!caption?.text && !onTap) return null;
  return (
    <Text accessibilityLabel={`marker:${caption?.text ?? ""}`} onPress={onTap}>
      {caption?.text}
    </Text>
  );
}
