import { ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";

import { errorText } from "../../hooks/useLoad";
import { adminToast } from "../../hooks/useAdminToast";
import { uploadAdminImage } from "../../services/adminRepository";

/** 여러 장 사진 — 첫 장이 대표. 끌어서 순서를 바꾸고, 여러 파일을 한 번에 올린다 */
export function PhotoGrid({
  label,
  value,
  onChange,
  folder,
  max = 10,
}: {
  label: string;
  value: string[];
  onChange: (urls: string[]) => void;
  folder: string;
  max?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const room = max - value.length;

  const upload = async (files: File[]) => {
    const picked = files.filter((f) => f.type.startsWith("image/")).slice(0, room);
    if (!picked.length) return;
    if (files.length > room) adminToast(`사진은 ${max}장까지예요. ${picked.length}장만 올려요.`);
    setBusy(true);
    try {
      const urls: string[] = [];
      for (const f of picked) urls.push(await uploadAdminImage(f, folder));
      onChange([...value, ...urls]);
    } catch (e) {
      adminToast(errorText(e, "사진을 올리지 못했어요."));
    } finally {
      setBusy(false);
    }
  };
  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  return (
    <div className="a-input">
      <span>
        {label} <em>{value.length}/{max} · 첫 장이 대표 · 끌어서 순서 변경</em>
      </span>
      <div
        className="a-photo-grid"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (drag == null && e.dataTransfer.files.length) void upload([...e.dataTransfer.files]);
        }}
      >
        {value.map((url, i) => (
          <div
            key={`${url}-${i}`}
            className={`a-photo ${drag === i ? "dragging" : ""}`}
            draggable
            onDragStart={() => setDrag(i)}
            onDragEnd={() => setDrag(null)}
            onDrop={(e) => {
              if (drag == null) return;
              e.preventDefault();
              e.stopPropagation();
              move(drag, i);
              setDrag(null);
            }}
          >
            <img src={url} alt="" />
            {i === 0 && <b className="a-photo-main">대표</b>}
            <button
              type="button"
              className="a-photo-x"
              aria-label={`${i + 1}번째 사진 빼기`}
              onClick={() => onChange(value.filter((_, j) => j !== i))}
            >
              <X size={12} />
            </button>
          </div>
        ))}
        {room > 0 && (
          <button type="button" className="a-photo a-photo-add" disabled={busy} onClick={() => input.current?.click()}>
            <ImagePlus size={20} />
            <small>{busy ? "올리는 중…" : "사진 추가"}</small>
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void upload([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
