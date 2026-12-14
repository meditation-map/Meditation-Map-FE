import { router, usePathname, useRootNavigationState } from "expo-router";
import { useEffect, useRef } from "react";
import { needsOnboarding } from "@/components/profile/accountRules";
import { isSupabaseConfigured } from "@/lib/supabase";
import { fetchMyProfile } from "@/services/profile/profileApi";
import { useAuthStore } from "@/stores/authStore";
import { useOnboardingSession } from "@/stores/onboardingSession";

/** 이 화면에 있는 동안은 기다린다 — 첫 화면은 로그인 직후 스스로 다른 화면으로 넘어가고, 가입 화면은 이미 떠 있다 */
const WAIT_PATHS = new Set(["/welcome", "/signup", "/auth/callback"]);

/**
 * 가입 마무리 게이트 (루트 레이아웃에서 한 번 쓴다).
 * 로그인한 계정의 약관·닉네임·관심사 중 빈 것이 있으면 어느 화면에 있든 /signup 을 띄운다.
 * 특정 탭이 보일 때만 확인하면 로그인 직후 다른 탭이 열렸을 때 놓친다 (네이티브 탭은 /profile 로 보내도 탭이 안 바뀔 수 있다).
 * 계정마다 이번 실행에서 한 번만 확인한다. 미루거나 마치면 onboardingSession 이 다시 묻지 않게 한다.
 */
export function useSignupGate(): void {
  const authReady = useAuthStore((s) => s.authReady);
  const userId = useAuthStore((s) => s.userId);
  const doneFor = useOnboardingSession((s) => s.doneFor);
  const pathname = usePathname();
  const navReady = !!useRootNavigationState()?.key;
  const checkedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!userId) checkedFor.current = null;
    if (!navReady || !authReady || !userId || !isSupabaseConfigured) return;
    if (checkedFor.current === userId || doneFor === userId || WAIT_PATHS.has(pathname)) return;
    // 관리자 콘솔(웹 /admin)은 가입 마무리를 강요하지 않는다
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return;

    checkedFor.current = userId;
    fetchMyProfile()
      .then((profile) => {
        const still = useAuthStore.getState().userId === userId;
        const done = useOnboardingSession.getState().doneFor === userId;
        if (still && !done && needsOnboarding(profile)) router.push("/signup");
      })
      .catch(() => {
        // 프로필을 못 받았으면 다음 화면 이동 때 다시 확인한다
        if (checkedFor.current === userId) checkedFor.current = null;
      });
  }, [navReady, authReady, userId, doneFor, pathname]);
}
