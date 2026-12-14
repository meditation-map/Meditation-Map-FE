import { useCallback, useEffect, useRef, useState } from "react";

import { AdminError } from "../services/adminRepository";

const toAdminError = (e: unknown) =>
  e instanceof AdminError ? e : new AdminError(e instanceof Error ? e.message : "불러오지 못했어요.");

/** 화면이 열릴 때(그리고 deps 가 바뀔 때) 데이터를 불러온다. reload 로 다시 부른다 */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<AdminError | null>(null);
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });
  const reload = useCallback(async () => {
    try {
      const next = await latest.current();
      setData(next);
      setError(null);
    } catch (e) {
      setError(toAdminError(e));
    }
  }, []);
  useEffect(() => {
    let alive = true;
    load().then(
      (next) => alive && setData(next),
      (e) => alive && setError(toAdminError(e))
    );
    return () => {
      alive = false;
    };
    // load 는 deps 로 바뀌는 값만 쓴다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, setData, error, reload };
}

export const errorText = (e: unknown, fallback = "저장하지 못했어요.") =>
  e instanceof AdminError ? e.message : e instanceof Error ? e.message || fallback : fallback;
