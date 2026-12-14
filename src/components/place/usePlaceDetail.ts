import { useEffect, useRef, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase";
import { fetchPlaceById, recordPlaceView } from "@/services/meditation/repositories/catalogRepository";
import type { MeditationPlace } from "@/services/meditation/types";

export type PlaceDetailState =
  | { status: "loading" }
  | { status: "ready"; place: MeditationPlace }
  | { status: "error"; reason: "not_found" | "network" | "not_configured" };

/**
 * 상세는 목록(가벼운 투영)이 아니라 `fetchPlaceById` 로 원본을 받는다 — 웹과 같은 목록/상세 차이.
 * 상세를 처음 받아 왔을 때 조회수를 한 번만 올린다(개발 모드 StrictMode 의 이중 실행에도 한 번).
 */
export function usePlaceDetail(placeId: string | undefined): { state: PlaceDetailState; reload: () => void } {
  const [state, setState] = useState<PlaceDetailState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const recordedRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const run = async (): Promise<PlaceDetailState> => {
      if (!placeId) return { status: "error", reason: "not_found" };
      if (!isSupabaseConfigured) return { status: "error", reason: "not_configured" };
      try {
        const place = await fetchPlaceById(placeId);
        return place ? { status: "ready", place } : { status: "error", reason: "not_found" };
      } catch {
        return { status: "error", reason: "network" };
      }
    };
    void run().then((next) => {
      if (cancelled) return;
      setState(next);
      if (next.status === "ready" && recordedRef.current !== next.place.id) {
        recordedRef.current = next.place.id;
        void recordPlaceView(next.place.id);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [placeId, attempt]);

  return {
    state,
    reload: () => {
      setState({ status: "loading" });
      setAttempt((n) => n + 1);
    },
  };
}
