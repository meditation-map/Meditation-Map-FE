import { router, type Href } from "expo-router";
import { Linking } from "react-native";

/** 관리자 배너·팝업 링크 — 앱 경로("/place/…", "/map")는 앱 안에서, http(s) 는 브라우저로 */
export function openPromoLink(link: string | null | undefined): void {
  const url = (link ?? "").trim();
  if (!url) return;
  if (url.startsWith("/")) router.push(url as Href);
  else if (/^https?:\/\//i.test(url)) void Linking.openURL(url);
}
