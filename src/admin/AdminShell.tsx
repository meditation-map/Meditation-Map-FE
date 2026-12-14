import { router, Slot, usePathname } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { useAuthStore } from "@/stores/authStore";
import { groupsForRole, pageForPath, type PageDef } from "./app/adminPages";
import { AdminGate } from "./components/auth/AdminGate";
import { AdminSidebar } from "./components/layout/AdminSidebar";
import { AdminTopbar } from "./components/layout/AdminTopbar";
import { ThemePanel } from "./components/settings/ThemePanel";
import { Toast } from "./components/ui/Toast";
import { useAdminToast } from "./hooks/useAdminToast";
import { useAdminDemo } from "./services/demoMode";
import { useTheme } from "./hooks/useTheme";
import { reveal } from "./utils/reveal";
import { readSaved, writeSaved } from "./utils/storage";
import "./styles/admin.css";
import "./pages/members.css";
import "./pages/notices.css";
import "./pages/overview.css";
import "./pages/reports.css";

const WIDE_KEY = "iro-admin-wide";
const FONT_HREF = "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";

/** Pretendard 웹폰트 (music_town 운영실과 같은 CDN). 한 번만 넣는다 */
function usePretendard() {
  useEffect(() => {
    if (document.querySelector(`link[href="${FONT_HREF}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);
}

/**
 * 웹 전용 관리자 콘솔 틀 — music_town 운영실 디자인(프레임·접히는 사이드바·상단 바·테마 패널).
 * 화면 내용은 expo-router <Slot /> 으로 각 /admin/* 경로가 채운다.
 */
export default function AdminShell() {
  usePretendard();
  const [theme, setTheme] = useTheme();
  const toast = useAdminToast();

  // 관리자 화면을 떠나면 html[data-mode] 를 지워 앱 웹 화면에 남지 않게 한다
  useEffect(() => () => void delete document.documentElement.dataset.mode, []);
  useEffect(() => {
    document.title = "IRO 운영실";
  }, []);

  return (
    <div className="a-root">
      <AdminGate>
        <AdminFrame theme={theme} setTheme={setTheme} />
      </AdminGate>
      {toast.stamp > 0 && <Toast text={toast.text} stamp={toast.stamp} />}
    </div>
  );
}

function AdminFrame({ theme, setTheme }: { theme: ReturnType<typeof useTheme>[0]; setTheme: ReturnType<typeof useTheme>[1] }) {
  const pathname = usePathname();
  const page = pageForPath(pathname);
  const email = useAuthStore((s) => s.email);
  const authLogout = useAuthStore((s) => s.logout);
  const demo = useAdminDemo((s) => s.on);
  const role = useAuthStore((s) => s.role);
  // 둘러보기는 개발자 화면까지 다 보여 준다
  const effectiveRole = demo ? "DEVELOPER" : role;
  const isDeveloper = effectiveRole === "DEVELOPER";
  const exitDemo = useAdminDemo((s) => s.exit);
  const logout = async () => (demo ? exitDemo() : authLogout());
  const [wide, setWide] = useState(() => readSaved(WIDE_KEY, false));
  const [menuOpen, setMenuOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const pageRef = useRef<HTMLElement>(null);

  // music_town 운영실처럼 지금 화면을 흐리게 빼고(0.26초) 다음 화면을 띄운다
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (p: PageDef) => {
    setMenuOpen(false);
    if (p.key === page.key) return;
    setLeaving(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      router.replace(p.href);
      setLeaving(false);
    }, 260);
  };
  // 화면을 바꾸면 맨 위로
  useEffect(() => {
    document.querySelector(".a-root")?.scrollTo({ top: 0 });
  }, [page.key]);

  const toggleWide = () =>
    setWide((w) => {
      writeSaved(WIDE_KEY, !w);
      return !w;
    });
  const closeSettings = useCallback(() => setSettings(false), []);

  return (
    <div className="a-stage">
      <div className={`a-frame ${wide ? "wide" : ""} ${menuOpen ? "mobile-menu-open" : ""}`}>
        <div id="admin-navigation" className="a-navigation">
          <AdminSidebar
            groups={groupsForRole(isDeveloper)}
            active={page.key}
            wide={wide}
            email={email}
            role={effectiveRole}
            demo={demo}
            onNavigate={go}
            onToggleWide={() => {
              if (window.matchMedia("(max-width: 900px)").matches) setMenuOpen(false);
              else toggleWide();
            }}
            onOpenSettings={() => setSettings(true)}
            onLogout={() => void logout()}
          />
        </div>
        <main className="a-main">
          <AdminTopbar
            page={page}
            onOpenSettings={() => setSettings(true)}
            onToggleMenu={() => setMenuOpen((open) => !open)}
            menuOpen={menuOpen}
            onLogout={logout}
            demo={demo}
          />
          <section className={`a-page ${leaving ? "is-out" : ""}`} key={page.key} ref={pageRef}>
            <div className="a-head">
              <div>
                <h1 className="a-title">{page.title}</h1>
                <p {...reveal(1)} className="a-subtitle rv">
                  {page.sub}
                </p>
              </div>
            </div>
            {page.developerOnly && !isDeveloper ? (
              <p className="a-banner">이 화면은 개발자(DEVELOPER) 권한이 있어야 볼 수 있어요.</p>
            ) : (
              <Slot />
            )}
          </section>
        </main>
      </div>
      <ThemePanel open={settings} onClose={closeSettings} theme={theme} setTheme={setTheme} />
    </div>
  );
}
