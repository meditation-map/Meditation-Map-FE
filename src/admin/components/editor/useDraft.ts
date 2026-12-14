import { useEffect, useRef, useState } from "react";

const PREFIX = "admin-draft:v1";

type Saved<T> = { at: number; value: T };

/**
 * 편집 중인 내용을 브라우저에 임시 저장한다 (meditation-map-fe 관리자와 같은 키 형식).
 * 같은 항목을 다시 열면 restore 배너로 불러올지 묻는다. 저장에 성공하면 clear().
 */
export function useDraft<T>(scope: string, recordKey: string, value: T, dirty: boolean) {
  const key = `${PREFIX}:${scope}:${recordKey}`;
  const [pending, setPending] = useState<Saved<T> | null>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as Saved<T>) : null;
    } catch {
      return null;
    }
  });
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const first = useRef(true);

  useEffect(() => {
    // 처음 열었을 때(아직 아무것도 안 고침)는 덮어쓰지 않는다 — 남아 있던 임시 저장을 지키려고
    if (first.current) {
      first.current = false;
      return;
    }
    if (!dirty || pending) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(key, JSON.stringify({ at: Date.now(), value }));
        setSavedAt(Date.now());
      } catch {
        // 저장소를 못 쓰면 임시 저장 없이 계속
      }
    }, 600);
    return () => clearTimeout(id);
  }, [key, value, dirty, pending]);

  const clear = () => {
    try {
      localStorage.removeItem(key);
    } catch {
      // 무시
    }
    setPending(null);
    setSavedAt(null);
  };

  return {
    /** 지난번에 저장하지 않고 닫은 내용 */
    pending,
    savedAt,
    /** 불러오기: 값을 돌려주고 배너를 닫는다 */
    restore: () => {
      const v = pending?.value ?? null;
      setPending(null);
      return v;
    },
    /** 배너만 닫는다 (임시 저장은 이번 편집으로 덮어쓴다) */
    dismiss: () => setPending(null),
    clear,
  };
}
