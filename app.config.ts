import type { ExpoConfig } from "expo/config";

/**
 * 공개 키만 여기로 들어온다 (EXPO_PUBLIC_* 는 앱 번들에 그대로 박힌다).
 * - 네이버 지도 Client ID: 콘솔에서 iOS 번들 ID / Android 패키지명으로 제한해 둔 키
 * - Supabase URL·anon 키: RLS 가 지키는 공개 키. service_role 키는 절대 넣지 않는다.
 */
const NAVER_MAP_CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID ?? "";

const config: ExpoConfig = {
  name: "bium",
  slug: "meditation-map",
  version: "1.0.0",
  orientation: "portrait",
  // bium 아이콘 (연하늘 배경 + 남색 글자, assets/images/brand/icon)
  icon: "./assets/images/brand/icon/icon.png",
  scheme: "meditationmap",
  userInterfaceStyle: "light",
  ios: {
    bundleIdentifier: "kr.healingmedit.app",
    icon: "./assets/images/brand/icon/icon.png",
    infoPlist: {
      NSLocationWhenInUseUsageDescription: "내 주변 명상 장소를 지도에 보여 주기 위해 위치를 사용합니다.",
    },
  },
  android: {
    package: "kr.healingmedit.app",
    adaptiveIcon: {
      backgroundColor: "#EAF3FC",
      foregroundImage: "./assets/images/brand/icon/android-foreground.png",
      backgroundImage: "./assets/images/brand/icon/android-background.png",
      monochromeImage: "./assets/images/brand/icon/android-monochrome.png",
    },
    permissions: ["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"],
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: "static",
    favicon: "./assets/images/brand/icon/favicon.png",
  },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#FFFAF8",
        // bium 글자 로고 (배경 투명). 문구는 앱 안 시작 화면(AppSplash)이 이어서 보여 준다
        image: "./assets/images/brand/bium-splash.png",
        imageWidth: 160,
      },
    ],
    "expo-secure-store",
    "expo-web-browser",
    [
      "expo-image-picker",
      {
        photosPermission: "프로필 사진을 고르기 위해 사진 보관함에 접근합니다.",
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission: "내 주변 명상 장소를 지도에 보여 주기 위해 위치를 사용합니다.",
      },
    ],
    ["@mj-studio/react-native-naver-map", { client_id: NAVER_MAP_CLIENT_ID }],
    [
      "expo-build-properties",
      {
        android: {
          // 네이버 지도 SDK 는 자체 maven 저장소에서 받는다
          extraMavenRepos: ["https://repository.map.naver.com/archive/maven"],
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
