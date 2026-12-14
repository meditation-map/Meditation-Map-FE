import { Tabs } from "expo-router/js-tabs";
import type { ReactNode } from "react";
import type { ColorValue } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { HOME_PALETTE } from "@/components/home/homeTheme";
import { useHomeModeStore } from "@/stores/homeModeStore";
import { colors } from "@/theme";

/**
 * 웹 전용 탭 레이아웃. NativeTabs 는 웹에서 화면 위쪽에 떠 있는 탭 목록으로 그려져
 * 지도 탭의 지역 칩 등 화면 상단을 가린다. 웹은 JS 하단 탭으로 앱과 같은 위치에 둔다.
 */
type IconProps = { color: string; size: number; focused: boolean };

const icon = (draw: (p: IconProps) => ReactNode) =>
  function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    const c = String(color);
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {draw({ color: c, size, focused })}
      </Svg>
    );
  };

const HomeIcon = icon(({ color, focused }) => (
  <Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" fill={focused ? color : "none"} />
));
const MapIcon = icon(({ color, focused }) => (
  <Path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" fill={focused ? `${color}22` : "none"} />
));
const HeartIcon = icon(({ color, focused }) => (
  <Path
    d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
    fill={focused ? color : "none"}
  />
));
const PersonIcon = icon(({ color, focused }) => (
  <>
    <Circle cx={12} cy={8} r={4} fill={focused ? color : "none"} />
    <Path d="M4 21a8 8 0 0 1 16 0" />
  </>
));

export default function TabsLayout() {
  const pal = HOME_PALETTE[useHomeModeStore((s) => s.mode)];
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: pal.deep,
        tabBarInactiveTintColor: colors.warmGray,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.hairline },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "홈", tabBarIcon: HomeIcon }} />
      <Tabs.Screen name="map" options={{ title: "지도", tabBarIcon: MapIcon }} />
      <Tabs.Screen name="favorites" options={{ title: "찜", tabBarIcon: HeartIcon }} />
      <Tabs.Screen name="profile" options={{ title: "마이", tabBarIcon: PersonIcon }} />
    </Tabs>
  );
}
