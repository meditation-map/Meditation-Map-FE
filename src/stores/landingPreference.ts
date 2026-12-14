/**
 * 랜딩(/welcome) 노출 제어 — 웹과 같은 규칙.
 * 비로그인 사용자가 처음 앱을 열면 랜딩을 먼저 보여 주고, "둘러볼래요"·로그인 뒤에는 다시 띄우지 않는다.
 * 웹은 브라우저 저장소를 썼지만 앱은 기기 저장소(AsyncStorage) 하나로 충분하다.
 *
 * 메모리 표시를 같이 둔다: AsyncStorage 쓰기는 비동기라, "둘러볼래요" 직후 홈이 바로 읽으면
 * 아직 저장 전이라 랜딩으로 되돌아갈 수 있다. 같은 앱 실행 안에서는 메모리 값이 먼저 이긴다.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "mm-landing-dismissed";

let dismissedInMemory = false;

export async function hasDismissedLanding(): Promise<boolean> {
  if (dismissedInMemory) return true;
  try {
    const stored = (await AsyncStorage.getItem(KEY)) === "1";
    if (stored) dismissedInMemory = true;
    return stored;
  } catch {
    return false;
  }
}

/** 즉시 메모리에 반영하고, 기기 저장이 끝나면 resolve 한다 (기다리지 않아도 같은 실행 안에서는 안전) */
export function dismissLanding(): Promise<void> {
  dismissedInMemory = true;
  return AsyncStorage.setItem(KEY, "1").catch(() => undefined);
}
