import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

import "../../pages/notices.css";
import "./editor.css";

/** music_town 공지 편집 창과 같은 큰 편집 대화상자. Esc·바깥 클릭으로 닫고 Tab 은 안에서만 돈다 */
export function EditorDialog({
  title,
  onClose,
  children,
  locked = false,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** 확인 창이 떠 있는 동안 등 — 키 입력·바깥 클릭을 무시한다 */
  locked?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => previous?.focus();
  }, []);
  return createPortal(
    <div
      className="a-notice-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !locked) onClose();
      }}
    >
      <div
        className={`a-notice-dialog ${wide ? "a-dialog-wide" : ""}`}
        inert={locked}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={ref}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (locked) return;
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
          if (e.key === "Tab") {
            const nodes = ref.current?.querySelectorAll<HTMLElement>(
              'button:not(:disabled), input:not(:disabled), textarea, select, [tabindex="0"]'
            );
            if (!nodes?.length) return;
            const first = nodes[0];
            const last = nodes[nodes.length - 1];
            if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        }}
      >
        <header className="a-notice-dialog-head">
          <h2>{title}</h2>
          <button type="button" className="a-icon-btn" aria-label="닫기" onClick={onClose}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </div>,
    document.querySelector(".a-root") ?? document.body
  );
}
