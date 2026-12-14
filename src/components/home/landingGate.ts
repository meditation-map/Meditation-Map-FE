/**
 * 홈 진입 게이트 판정 (웹 GuestLandingGate 대응).
 *
 * landingPreference.dismissLanding() 은 기기 저장소에 "던져 놓고" 기다리지 않는다.
 * 랜딩에서 "둘러볼래요" 를 누르자마자 홈으로 돌아오면 저장이 끝나기 전에 hasDismissedLanding() 을 읽어
 * 다시 랜딩으로 튕길 수 있어서, 이 앱 실행 동안은 메모리 표시를 먼저 본다.
 */
import { dismissLanding, hasDismissedLanding } from "@/stores/landingPreference";

let dismissedThisSession = false;

/** 랜딩을 지나쳤다고 표시 (기기 저장소 + 메모리) */
export function markLandingDismissed(): void {
  dismissedThisSession = true;
  dismissLanding();
}

/** 메모리 표시가 있으면 저장소를 읽지 않는다 */
export async function isLandingDismissed(): Promise<boolean> {
  if (dismissedThisSession) return true;
  const stored = await hasDismissedLanding();
  if (stored) dismissedThisSession = true;
  return stored;
}

export type GateDecision = "pending" | "home" | "welcome";

/**
 * 세션 부트스트랩 전이거나 저장소를 아직 못 읽었으면 판단을 보류한다
 * — 로그인 사용자가 잠깐 랜딩으로 튕기는 것을 막는다(웹과 같은 이유).
 */
export function decideGate(authReady: boolean, isAuthed: boolean, dismissed: boolean | null): GateDecision {
  if (!authReady) return "pending";
  if (isAuthed) return "home";
  if (dismissed === null) return "pending";
  return dismissed ? "home" : "welcome";
}

/** 테스트 전용 — 메모리 표시 초기화 */
export function __resetLandingGateForTest(): void {
  dismissedThisSession = false;
}
