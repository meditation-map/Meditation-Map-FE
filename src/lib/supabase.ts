import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

/** .env 에 Supabase 값이 들어왔는지. 없으면 화면은 "연결 전" 안내를 띄운다. */
export const isSupabaseConfigured = url.length > 0 && anonKey.length > 0;

let client: SupabaseClient | null = null;

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super("Supabase 연결 정보가 없습니다. .env 의 EXPO_PUBLIC_SUPABASE_URL·EXPO_PUBLIC_SUPABASE_ANON_KEY 를 확인하세요.");
    this.name = "SupabaseNotConfiguredError";
  }
}

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) throw new SupabaseNotConfiguredError();
  if (!client) {
    client = createClient(url, anonKey, {
      auth: {
        // 세션 토큰은 기기 저장소에 둔다. 웹 정적 빌드(SSR)에서는 window 가 없으므로 저장하지 않는다.
        storage: Platform.OS === "web" && typeof window === "undefined" ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: "pkce",
      },
    });
    // 앱이 포그라운드일 때만 토큰 자동 갱신 (Supabase RN 가이드 권장)
    if (Platform.OS !== "web") {
      AppState.addEventListener("change", (state) => {
        if (!client) return;
        if (state === "active") client.auth.startAutoRefresh();
        else client.auth.stopAutoRefresh();
      });
    }
  }
  return client;
}
