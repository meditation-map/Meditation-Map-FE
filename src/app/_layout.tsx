import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import AppSplash from "@/components/common/AppSplash";
import Toaster from "@/components/common/Toaster";
import { useSignupGate } from "@/components/signup/useSignupGate";
import { useAccent } from "@/theme/accent";
import { useAuthStore } from "@/stores/authStore";
import { useCatalogStore } from "@/stores/catalogStore";
import { useFavoritesStore } from "@/stores/favoritesStore";
import { useHomeModeStore } from "@/stores/homeModeStore";
import { colors } from "@/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const authReady = useAuthStore((s) => s.authReady);
  // 로그인했는데 가입(약관·닉네임·관심사)이 덜 끝났으면 어느 화면에서든 /signup 을 띄운다
  useSignupGate();
  const accent = useAccent();
  const pathname = usePathname();
  // 관리자 콘솔(웹 /admin)로 바로 들어오면 앱 스플래시를 건너뛴다
  const [skipSplash] = useState(() => pathname === "/admin" || pathname.startsWith("/admin/"));

  useEffect(() => {
    void (async () => {
      await useFavoritesStore.getState().load();
      await useAuthStore.getState().bootstrapAuth();
      // 로그인 상태면 서버 찜 목록으로 맞춘다 (웹과 같은 순서)
      void useFavoritesStore.getState().pullFromServer();
    })();
    void useCatalogStore.getState().hydrate();
    void useHomeModeStore.getState().load();
  }, []);

  useEffect(() => {
    if (authReady) void SplashScreen.hideAsync();
  }, [authReady]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerTintColor: accent.p600,
            headerTitleStyle: { color: colors.text900, fontWeight: "700" },
            headerStyle: { backgroundColor: colors.warmCream },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: "minimal",
            contentStyle: { backgroundColor: colors.warmCream },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="welcome" options={{ headerShown: false, animation: "fade" }} />
          <Stack.Screen name="signup" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="place/[placeId]" options={{ title: "", headerTransparent: true }} />
          <Stack.Screen name="region/[regionId]/index" options={{ title: "지역" }} />
          <Stack.Screen name="region/[regionId]/experts" options={{ title: "명상 전문가" }} />
          <Stack.Screen name="expert/[expertId]/index" options={{ title: "전문가" }} />
          <Stack.Screen name="expert/[expertId]/class/[programId]" options={{ title: "클래스" }} />
          <Stack.Screen name="expert-profile" options={{ title: "전문가 프로필" }} />
          <Stack.Screen name="notice" options={{ title: "공지사항" }} />
          <Stack.Screen name="inquiry" options={{ title: "1:1 문의" }} />
          <Stack.Screen name="service-info" options={{ title: "서비스 안내" }} />
          <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
          {/* 웹 전용 관리자 콘솔 (앱에서는 admin/_layout 이 홈으로 보낸다) */}
          <Stack.Screen name="admin" options={{ headerShown: false, title: "IRO 운영실" }} />
        </Stack>
        <Toaster />
        {!skipSplash && <AppSplash ready={authReady} />}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
