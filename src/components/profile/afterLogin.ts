import { dismissLanding } from "@/stores/landingPreference";
import { useFavoritesStore } from "@/stores/favoritesStore";

/** 로그인 직후 공통 처리 — 랜딩을 다시 띄우지 않고, 서버 찜 목록으로 맞춘다 (웹과 같은 순서) */
export function afterLogin(): void {
  dismissLanding();
  void useFavoritesStore.getState().pullFromServer();
}
