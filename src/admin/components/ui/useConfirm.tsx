import { useCallback, useState } from "react";

import { ConfirmDialog } from "./ConfirmDialog";

type Ask = { title: string; desc?: string; label: string; tone?: "primary" | "danger"; run: () => void | Promise<void> };

/** "정말 ~할까요?" 확인 창. ask({...}) 로 띄우고, element 를 화면 어딘가에 둔다 */
export function useConfirm() {
  const [current, setCurrent] = useState<Ask | null>(null);
  // 닫히는 애니메이션 동안 문구가 비지 않게 마지막 내용을 남겨 둔다
  const [shown, setShown] = useState<Ask>({ title: "", label: "확인", run: () => {} });
  const ask = useCallback((a: Ask) => {
    setShown(a);
    setCurrent(a);
  }, []);
  const cancel = useCallback(() => setCurrent(null), []);
  const element = (
    <ConfirmDialog
      open={current !== null}
      title={shown.title}
      confirmLabel={shown.label}
      tone={shown.tone ?? "primary"}
      onCancel={cancel}
      onConfirm={() => {
        const run = current?.run;
        setCurrent(null);
        void run?.();
      }}
    >
      {shown.desc}
    </ConfirmDialog>
  );
  return { ask, open: current !== null, element };
}
