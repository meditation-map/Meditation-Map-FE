import { Redirect } from "expo-router";

/** 관리자 콘솔은 웹 전용 — 앱(iOS·Android)에서는 홈으로 돌려보낸다. 웹은 _layout.web.tsx */
export default function AdminLayout() {
  return <Redirect href="/" />;
}
