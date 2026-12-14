import { ImagePlus, Link2, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

import { errorText } from "../../hooks/useLoad";
import { adminToast } from "../../hooks/useAdminToast";
import { uploadAdminImage } from "../../services/adminRepository";

/** 사진 한 장 — 파일 선택·끌어다 놓기로 올리거나 주소를 붙여 넣는다 */
export function ImageField({
  label,
  value,
  onChange,
  folder,
  round = false,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: string;
  round?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [typing, setTyping] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      onChange(await uploadAdminImage(file, folder));
    } catch (e) {
      adminToast(errorText(e, "사진을 올리지 못했어요."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="a-input">
      <span>{label}</span>
      <div
        className={`a-image-field ${over ? "over" : ""} ${round ? "round" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void upload(e.dataTransfer.files[0]);
        }}
      >
        <div className="a-image-thumb">
          {value ? <img src={value} alt="" /> : <ImagePlus size={22} />}
        </div>
        <div className="a-image-side">
          <div className="a-btn-row">
            <button type="button" className="a-btn a-btn-ghost" disabled={busy} onClick={() => input.current?.click()}>
              <ImagePlus size={14} /> {busy ? "올리는 중…" : value ? "바꾸기" : "사진 올리기"}
            </button>
            <button type="button" className="a-btn a-btn-ghost" onClick={() => setTyping((t) => !t)}>
              <Link2 size={14} /> 주소 입력
            </button>
            {value && (
              <button type="button" className="a-btn a-btn-ghost a-btn-del" onClick={() => onChange("")}>
                <Trash2 size={14} /> 빼기
              </button>
            )}
          </div>
          {typing && (
            <input value={value} placeholder="https://…" onChange={(e) => onChange(e.target.value.trim())} />
          )}
          <small className="a-cap">파일을 여기로 끌어다 놓아도 돼요</small>
        </div>
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
