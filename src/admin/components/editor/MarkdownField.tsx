import { useRef, useState } from "react";

const BLOCKS = [
  { label: "텍스트", hint: "일반 문단", insert: "" },
  { label: "제목 1", hint: "#", insert: "# " },
  { label: "제목 2", hint: "##", insert: "## " },
  { label: "제목 3", hint: "###", insert: "### " },
  { label: "글머리 목록", hint: "-", insert: "- " },
  { label: "번호 목록", hint: "1.", insert: "1. " },
  { label: "인용", hint: ">", insert: "> " },
  { label: "구분선", hint: "---", insert: "---\n" },
];

/**
 * 마크다운 입력칸 — 줄 맨 앞에서 "/" 를 누르면 블록 메뉴가 뜬다 (meditation-map-fe 관리자와 같은 동작).
 * **굵게**, [링크](https://…) 같은 마크다운을 그대로 써도 된다.
 */
export function MarkdownField({
  label,
  value,
  onChange,
  rows = 5,
  placeholder,
  max,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  max?: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [menu, setMenu] = useState<{ at: number; active: number } | null>(null);

  const choose = (i: number) => {
    if (!menu) return;
    const block = BLOCKS[i];
    // "/" 한 글자를 블록 표식으로 바꾼다
    const next = value.slice(0, menu.at) + block.insert + value.slice(menu.at + 1);
    onChange(next);
    setMenu(null);
    const caret = menu.at + block.insert.length;
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(caret, caret);
    });
  };

  return (
    <label className="a-input a-md">
      <span>
        {label}
        <em>
          마크다운 · 줄 맨 앞에서 / 로 블록 선택{max ? ` · ${value.length}/${max}` : ""}
        </em>
      </span>
      <textarea
        ref={ref}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          const v = e.target.value;
          const pos = e.target.selectionStart;
          onChange(v);
          const lineStart = v.lastIndexOf("\n", pos - 2) + 1;
          if (v[pos - 1] === "/" && pos - 1 === lineStart && v.length > value.length) setMenu({ at: pos - 1, active: 0 });
          else if (menu) setMenu(null);
        }}
        onBlur={() => setTimeout(() => setMenu(null), 150)}
        onKeyDown={(e) => {
          if (!menu) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const d = e.key === "ArrowDown" ? 1 : -1;
            setMenu({ ...menu, active: (menu.active + d + BLOCKS.length) % BLOCKS.length });
          } else if (e.key === "Enter") {
            e.preventDefault();
            choose(menu.active);
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            setMenu(null);
          }
        }}
      />
      {menu && (
        <div className="a-md-menu" role="listbox" aria-label="블록 선택">
          {BLOCKS.map((b, i) => (
            <button
              type="button"
              key={b.label}
              role="option"
              aria-selected={i === menu.active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(i);
              }}
            >
              {b.label}
              <small>{b.hint}</small>
            </button>
          ))}
        </div>
      )}
    </label>
  );
}

/** 미리보기용 — 마크다운 표식을 걷어낸 글 */
export const plainText = (md: string) =>
  md
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^---$/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\[(.+?)\]\((.+?)\)/g, "$1");
