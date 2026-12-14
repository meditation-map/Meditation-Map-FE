import { Copy, LogOut } from "lucide-react";
import { useState, type ReactNode } from "react";

import BiumLogo from "@/components/ui/BiumLogo";
import { isSupabaseConfigured } from "@/lib/supabase";
import { STAFF_ROLES, useAuthStore, type SocialProvider } from "@/stores/authStore";
import { isLocalHost, useAdminDemo } from "../../services/demoMode";
import "./admin-gate.css";

/**
 * 직원(profiles.role 이 ADMIN·DEVELOPER)에게만 콘솔을 보여 준다.
 * 로그인은 앱과 같은 소셜 로그인(authStore)을 쓴다. 권한 자체는 서버 RLS(is_staff())가 막는다 — 이 화면은 안내용.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const authReady = useAuthStore((s) => s.authReady);
  const userId = useAuthStore((s) => s.userId);
  const email = useAuthStore((s) => s.email);
  const role = useAuthStore((s) => s.role);
  const signIn = useAuthStore((s) => s.signInWithProvider);
  const logout = useAuthStore((s) => s.logout);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const demo = useAdminDemo((s) => s.on);
  const enterDemo = useAdminDemo((s) => s.enter);
  const local = isLocalHost();

  if (demo) return <>{children}</>;
  const loading = isSupabaseConfigured && (!authReady || (!!userId && role == null));
  if (!loading && userId && role && STAFF_ROLES.has(role)) return <>{children}</>;

  const login = async (provider: SocialProvider) => {
    setBusy(true);
    setError(null);
    try {
      await signIn(provider);
    } catch {
      setError("로그인을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="a-stage a-gate">
      <div className="a-gate-card">
        <div className="a-gate-brand">
          <BiumLogo height={40} color="currentColor" />
        </div>
        <h1>운영실 로그인</h1>
        {!isSupabaseConfigured ? (
          <p>Supabase 설정(EXPO_PUBLIC_SUPABASE_URL·ANON_KEY)이 없어 관리자 화면을 열 수 없어요.</p>
        ) : loading ? (
          <p>로그인 상태를 확인하고 있어요…</p>
        ) : !userId ? (
          <>
            <p>관리자로 지정된 계정으로 로그인해 주세요.</p>
            {error && <p className="a-gate-error">{error}</p>}
            <div className="a-gate-actions a-gate-social">
              <button type="button" className="a-btn a-gate-kakao" disabled={busy} onClick={() => void login("kakao")}>
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 3C6.48 3 2 6.47 2 10.75c0 2.75 1.85 5.16 4.63 6.54l-1.18 4.06a.3.3 0 0 0 .46.33l4.73-3.21c.45.05.9.08 1.36.08 5.52 0 10-3.49 10-7.8S17.52 3 12 3Z"
                  />
                </svg>
                카카오로 로그인
              </button>
              <button type="button" className="a-btn a-gate-naver" disabled={busy} onClick={() => void login("naver")}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="currentColor" d="M16.27 12.84 7.48 0H0v24h7.73V11.16L16.52 24H24V0h-7.73z" />
                </svg>
                네이버로 로그인
              </button>
              <button type="button" className="a-btn a-gate-google" disabled={busy} onClick={() => void login("google")}>
                <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.43h11a9.4 9.4 0 0 1-4.08 6.17v5h6.6c3.86-3.55 6.09-8.78 6.09-14.68Z" />
                  <path fill="#34A853" d="M24 44c5.51 0 10.13-1.83 13.51-4.86l-6.6-5c-1.83 1.23-4.18 1.96-6.91 1.96-5.32 0-9.83-3.59-11.44-8.42H5.74v5.16A20 20 0 0 0 24 44Z" />
                  <path fill="#FBBC05" d="M12.56 27.68a12 12 0 0 1 0-7.36v-5.16H5.74a20 20 0 0 0 0 17.68Z" />
                  <path fill="#EA4335" d="M24 11.9c3 0 5.69 1.03 7.81 3.05l5.86-5.86A19.6 19.6 0 0 0 24 4 20 20 0 0 0 5.74 15.16l6.82 5.16C14.17 15.49 18.68 11.9 24 11.9Z" />
                </svg>
                Google로 로그인
              </button>
            </div>
          </>
        ) : (
          <>
            <p>
              {email ? <b>{email}</b> : "이 계정"}에는 관리자 권한이 없어요. 개발자(DEVELOPER)에게 아래 ID 를 전달해 권한을
              요청해 주세요.
            </p>
            <code className="a-gate-id">{userId}</code>
            <div className="a-gate-actions">
              <button type="button" className="a-btn a-btn-ghost" onClick={() => void navigator.clipboard?.writeText(userId)}>
                <Copy size={14} /> ID 복사
              </button>
              <button type="button" className="a-btn a-btn-ghost" onClick={() => void logout()}>
                <LogOut size={14} /> 로그아웃
              </button>
            </div>
          </>
        )}
        {local && (
          <div className="a-gate-demo">
            <p>로컬 개발용 — 샘플 데이터로 모든 화면을 둘러봐요. 실제 DB 에는 저장되지 않아요.</p>
            <button type="button" className="a-gate-preview" onClick={enterDemo}>
              로컬 둘러보기 <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
