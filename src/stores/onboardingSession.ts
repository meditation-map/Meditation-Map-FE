import { create } from "zustand";

/**
 * 이번 실행에서 가입 마무리(온보딩)를 끝냈거나 미룬 계정.
 * 값이 여전히 비어 있으면 앱을 다시 켰을 때 또 묻는다 (저장하지 않는다).
 */
interface OnboardingSessionState {
  doneFor: string | null;
  markDone: (userId: string | null) => void;
}

export const useOnboardingSession = create<OnboardingSessionState>((set) => ({
  doneFor: null,
  markDone: (userId) => set({ doneFor: userId }),
}));
