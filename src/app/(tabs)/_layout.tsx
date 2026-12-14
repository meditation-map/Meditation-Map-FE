import { NativeTabs } from "expo-router/native-tabs";

import { HOME_PALETTE } from "@/components/home/homeTheme";
import { useHomeModeStore } from "@/stores/homeModeStore";
import { colors } from "@/theme";

/** 웹 하단 탭(홈·지도·찜·마이)과 같은 구성 */
export default function TabsLayout() {
  // 메인 요가/명상 모드 색을 탭에도 맞춘다 (요가 초록 · 명상 보라)
  const pal = HOME_PALETTE[useHomeModeStore((s) => s.mode)];
  return (
    <NativeTabs
      backgroundColor={colors.white}
      indicatorColor={pal.soft}
      iconColor={{ default: colors.warmGray, selected: pal.deep }}
      labelStyle={{ default: { color: colors.warmGray }, selected: { color: pal.deep } }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>홈</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="map">
        <NativeTabs.Trigger.Label>지도</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "map", selected: "map.fill" }} md="map" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="favorites">
        <NativeTabs.Trigger.Label>찜</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "heart", selected: "heart.fill" }} md="favorite" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>마이</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person", selected: "person.fill" }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
