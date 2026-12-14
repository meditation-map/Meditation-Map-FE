import { LogOut, PanelLeft, Settings } from "lucide-react";
import { useRef } from "react";

import BiumLogo from "@/components/ui/BiumLogo";
import type { PageDef } from "../../app/adminPages";
import { useSlidingPill } from "../../hooks/useSlidingPill";
import "./admin-sidebar.css";

type Props = {
  groups: PageDef[][];
  active: string;
  wide: boolean;
  email: string | null;
  demo: boolean;
  role: string | null;
  onNavigate: (page: PageDef) => void;
  onToggleWide: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
};

export function AdminSidebar({ groups, active, wide, email, role, demo, onNavigate, onToggleWide, onOpenSettings, onLogout }: Props) {
  const nav = useRef<HTMLElement>(null);
  const pill = useSlidingPill(nav, active);
  return (
    <aside className="a-side">
      <div className="a-brand-row">
        <div className="a-brand-logo">
          <BiumLogo height={wide ? 30 : 11} accessibilityLabel="IRO" />
        </div>
      </div>
      <button
        type="button"
        className="a-nav-btn"
        aria-label={wide ? "사이드바 접기" : "사이드바 펼치기"}
        aria-expanded={wide}
        onClick={onToggleWide}
      >
        <PanelLeft size={18} style={{ flex: "none" }} />
        <span className="a-label">사이드바 접기</span>
        <span className="a-tip">사이드바 펼치기</span>
      </button>
      <nav className="a-nav" ref={nav}>
        <div className="a-pill" ref={pill} />
        {groups.map((group, gi) => (
          <div key={gi} style={{ display: "contents" }}>
            {gi > 0 && <div className="a-sep" />}
            {group.map((p) => (
              <button
                type="button"
                key={p.key}
                data-key={p.key}
                className="a-nav-btn"
                aria-current={p.key === active ? "page" : undefined}
                aria-label={p.label}
                onClick={() => onNavigate(p)}
              >
                <span style={{ display: "flex", flex: "none" }}>
                  <p.icon size={18} />
                </span>
                <span className="a-label">{p.label}</span>
                <span className="a-tip">{p.label}</span>
              </button>
            ))}
          </div>
        ))}
        <div style={{ flex: 1 }} />
        <div className="a-sep" />
        <button type="button" className="a-nav-btn" aria-label="화면 설정" aria-haspopup="dialog" onClick={onOpenSettings}>
          <Settings size={18} style={{ flex: "none" }} />
          <span className="a-label">화면 설정</span>
          <span className="a-tip">화면 설정</span>
        </button>
        <button type="button" className="a-nav-btn" aria-label="로그아웃" onClick={onLogout}>
          <LogOut size={18} style={{ flex: "none" }} />
          <span className="a-label">{demo ? "둘러보기 끝내기" : "로그아웃"}</span>
          <span className="a-tip">{demo ? "둘러보기 끝내기" : "로그아웃"}</span>
        </button>
      </nav>
      <div className="a-me-row">
        <div className="a-me">{role === "DEVELOPER" ? "개발" : "운영"}</div>
        <span className="a-label">
          {role === "DEVELOPER" ? "개발자" : "운영자"}
          <small>{demo ? "로컬 둘러보기 · 샘플 데이터" : (email ?? "관리자 계정")}</small>
        </span>
      </div>
    </aside>
  );
}
