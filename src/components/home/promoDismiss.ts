import AsyncStorage from "@react-native-async-storage/async-storage";

/** "오늘 하루 보지 않기" — 팝업 id 별로 그날 날짜(YYYY-MM-DD, 기기 시간)를 기억한다 */
const key = (id: string) => `bium-promo-hidden-${id}`;

export function todayStamp(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export async function isHiddenToday(id: string): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(key(id))) === todayStamp();
  } catch {
    return false;
  }
}

export function hideToday(id: string): Promise<void> {
  return AsyncStorage.setItem(key(id), todayStamp()).catch(() => undefined);
}

/** 같은 앱 실행 안에서 이미 보여 준 팝업 (닫으면 다시 안 띄운다) */
export const shownThisSession = new Set<string>();
