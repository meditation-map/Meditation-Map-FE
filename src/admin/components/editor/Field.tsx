import type { InputHTMLAttributes, ReactNode } from "react";

/** 한 줄 입력칸 (a-input 스타일) */
export function Field({
  label,
  hint,
  value,
  onChange,
  max,
  ...rest
}: {
  label: ReactNode;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  max?: number;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <label className="a-input">
      <span>
        {label}
        {(hint || max) && <em>{[hint, max ? `${value.length}/${max}` : ""].filter(Boolean).join(" · ")}</em>}
      </span>
      <input value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  );
}

/** 여러 줄 입력칸 — 한 줄에 하나씩 쓰는 목록용 */
export function LinesField({
  label,
  value,
  onChange,
  rows = 3,
  placeholder,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="a-input">
      <span>
        {label}
        <em>한 줄에 하나씩</em>
      </span>
      <textarea
        rows={rows}
        value={value.join("\n")}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.split("\n"))}
      />
    </label>
  );
}

/** 칩으로 여러 개 고르기 */
export function ChipPicker<T extends string>({
  label,
  options,
  value,
  onChange,
  single = false,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T[];
  onChange: (v: T[]) => void;
  single?: boolean;
}) {
  return (
    <div className="a-input">
      <span>
        {label}
        {!single && value.length > 0 && <em>{value.length}개 선택</em>}
      </span>
      <div className="a-chips" style={{ marginBottom: 0 }}>
        {options.map((o) => {
          const on = value.includes(o.id);
          return (
            <button
              type="button"
              key={o.id}
              className="a-chip"
              aria-pressed={on}
              onClick={() => onChange(single ? [o.id] : on ? value.filter((v) => v !== o.id) : [...value, o.id])}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** 한 줄씩 쓴 목록을 저장용으로 정리 */
export const cleanLines = (lines: string[] | undefined) => (lines ?? []).map((l) => l.trim()).filter(Boolean);
