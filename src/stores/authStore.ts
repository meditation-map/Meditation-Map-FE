/**
 * 로그인 상태 (Supabase Auth). 웹 authStore 와 같은 필드 이름(accessToken·email·role·authReady)을 유지해
 * 화면 코드가 그대로 옮겨지게 한다. accessToken 은 "세션 있음" 표시로만 쓴다.
 */
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import type { Provider } from "@supabase/supabase-js";
import { Platform } from "react-native";
import { create } from "zustand";
import type { ConsentRecord } from "@/components/profile/terms";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

/** 직원 권한 — ADMIN(운영) · DEVELOPER(운영 + 회원 권한 지정). supabase 20261214010000_roles_admin_developer.sql */
export const STAFF_ROLES = new Set(["ADMIN", "DEVELOPER"]);

/**
 * 소셜 로그인. 카카오·구글은 Supabase 기본 공급자,
 * 네이버는 Supabase 커스텀 OAuth 공급자 `custom:naver` (docs/SUPABASE.md · supabase/functions/naver-userinfo).
 */
export type SocialProvider = "kakao" | "google" | "naver";

const OAUTH_PROVIDER: Record<SocialProvider, string> = { kakao: "kakao", google: "google", naver: "custom:naver" };

interface AuthState {
  accessToken: string | null;
  userId: string | null;
  email: string | null;
  role: string | null;
  authReady: boolean;
  bootstrapAuth: () => Promise<void>;
  /**
   * "redirecting" 은 웹 전용 — 페이지 전체가 로그인 화면으로 넘어가고, 돌아온 뒤 /auth/callback 이
   * completeWebSignIn 으로 마무리한다.
   */
  signInWithProvider: (provider: SocialProvider) => Promise<"ok" | "cancelled" | "redirecting">;
  /** 웹: /auth/callback 에 붙어 온 code 를 세션으로 바꾸고, 로그인 전에 있던 경로를 돌려준다 */
  completeWebSignIn: (code: string) => Promise<string>;
  /** 가입 1/4 에서 받은 약관 동의를 계정 메타데이터에 남긴다 */
  saveConsents: (consents: ConsentRecord) => Promise<void>;
  logout: () => Promise<void>;
  isStaff: () => boolean;
  isAuthenticated: () => boolean;
}

let listening = false;

/** 웹 로그인으로 자리를 비우기 전 경로. 돌아와서 그 자리로 보낸다 */
const RETURN_TO_KEY = "auth:returnTo";
const DEFAULT_RETURN_TO = "/profile";

async function loadRole(userId: string): Promise<string> {
  const { data } = await getSupabase().from("profiles").select("role").eq("id", userId).maybeSingle();
  return data?.role ?? "MEMBER";
}

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: null,
  userId: null,
  email: null,
  role: null,
  authReady: false,

  bootstrapAuth: async () => {
    if (!isSupabaseConfigured) {
      set({ accessToken: null, userId: null, email: null, role: null, authReady: true });
      return;
    }
    const sb = getSupabase();
    if (!listening) {
      listening = true;
      sb.auth.onAuthStateChange((_event, session) => {
        if (!session) {
          set({ accessToken: null, userId: null, email: null, role: null, authReady: true });
          return;
        }
        set({ accessToken: session.access_token, userId: session.user.id, email: session.user.email ?? null });
        void loadRole(session.user.id).then((role) => set({ role }));
      });
    }
    const { data } = await sb.auth.getSession();
    const session = data.session;
    if (!session) {
      set({ accessToken: null, userId: null, email: null, role: null, authReady: true });
      return;
    }
    const role = await loadRole(session.user.id).catch(() => "MEMBER");
    set({
      accessToken: session.access_token,
      userId: session.user.id,
      email: session.user.email ?? null,
      role,
      authReady: true,
    });
  },

  signInWithProvider: async (provider) => {
    const sb = getSupabase();
    if (Platform.OS === "web") {
      // 팝업(openAuthSessionAsync)은 모바일 브라우저·인앱 브라우저에서 막히기 쉬워 페이지 전체를 넘긴다.
      const { pathname, search, origin } = window.location;
      const here = pathname + search;
      const returnTo = pathname === "/welcome" || pathname.startsWith("/auth/") ? DEFAULT_RETURN_TO : here;
      window.sessionStorage.setItem(RETURN_TO_KEY, returnTo);
      const { error } = await sb.auth.signInWithOAuth({
        provider: OAUTH_PROVIDER[provider] as Provider,
        options: { redirectTo: `${origin}/auth/callback` },
      });
      if (error) throw new Error(error.message);
      return "redirecting";
    }
    const redirectTo = Linking.createURL("auth/callback");
    const { data, error } = await sb.auth.signInWithOAuth({
      // 커스텀 공급자(custom:*)는 supabase-js 의 Provider 목록에 없어 넓혀 넘긴다
      provider: OAUTH_PROVIDER[provider] as Provider,
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error || !data.url) throw new Error(error?.message ?? "로그인을 시작하지 못했어요.");
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== "success") return "cancelled";
    const url = new URL(result.url);
    const errorDescription = url.searchParams.get("error_description");
    if (errorDescription) throw new Error(errorDescription);
    const code = url.searchParams.get("code");
    if (!code) throw new Error("로그인 응답에 code 가 없어요.");
    const { error: exchangeError } = await sb.auth.exchangeCodeForSession(code);
    if (exchangeError) throw new Error(exchangeError.message);
    await get().bootstrapAuth();
    return "ok";
  },

  completeWebSignIn: async (code) => {
    const { error } = await getSupabase().auth.exchangeCodeForSession(code);
    if (error) throw new Error(error.message);
    await get().bootstrapAuth();
    const returnTo = window.sessionStorage.getItem(RETURN_TO_KEY);
    window.sessionStorage.removeItem(RETURN_TO_KEY);
    return returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : DEFAULT_RETURN_TO;
  },

  saveConsents: async (consents) => {
    const { error } = await getSupabase().auth.updateUser({ data: { consents } });
    if (error) throw new Error("약관 동의를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
  },

  logout: async () => {
    if (isSupabaseConfigured) {
      try {
        await getSupabase().auth.signOut();
      } catch {
        // 로컬 상태는 항상 비운다
      }
    }
    set({ accessToken: null, userId: null, email: null, role: null, authReady: true });
  },

  isStaff: () => STAFF_ROLES.has(get().role ?? ""),
  isAuthenticated: () => !!get().accessToken,
}));
