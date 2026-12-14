import { ChevronRight, ExternalLink, LogOut, Menu, Sun } from "lucide-react";
import { useState } from "react";

import type { PageDef } from "../../app/adminPages";
import "./admin-topbar.css";

type Props = {
  page: PageDef;
  onOpenSettings: () => void;
  onToggleMenu: () => void;
  menuOpen: boolean;
  onLogout: () => Promise<void>;
  demo: boolean;
};

export function AdminTopbar({ page, onOpenSettings, onToggleMenu, menuOpen, onLogout, demo }: Props) {
  const [signingOut, setSigningOut] = useState(false);
  const logout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await onLogout();
    } finally {
      setSigningOut(false);
    }
  };
  return (
    <header className="a-top">
      <button
        type="button"
        className="a-icon-btn a-mobile-menu"
        aria-label="운영실 메뉴"
        aria-expanded={menuOpen}
        aria-controls="admin-navigation"
        onClick={onToggleMenu}
      >
        <Menu size={20} />
      </button>
      <div className="a-crumbs" key={page.key}>
        {page.group}
        <ChevronRight size={13} />
        <b>{page.label}</b>
      </div>
      <div className="a-top-right">
        {demo ? (
          <span className="a-badge b-amber" title="샘플 데이터 — 새로고침하면 처음으로 돌아가요">
            로컬 둘러보기
          </span>
        ) : (
          <span className="a-live">
            <i />
            Live
          </span>
        )}
        <a className="a-icon-btn" href="/" target="_blank" rel="noreferrer" aria-label="앱 화면 새 창으로 열기" title="앱 화면 열기">
          <ExternalLink size={16} />
        </a>
        <button type="button" className="a-icon-btn" aria-label="화면 설정" onClick={onOpenSettings}>
          <Sun size={16} />
        </button>
        <button type="button" className="a-btn a-btn-ghost a-top-logout" disabled={signingOut} onClick={() => void logout()}>
          <LogOut size={16} aria-hidden="true" />
          {demo ? "둘러보기 끝내기" : signingOut ? "로그아웃 중…" : "로그아웃"}
        </button>
      </div>
    </header>
  );
}
