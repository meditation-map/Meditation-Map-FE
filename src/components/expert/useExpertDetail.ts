import { useEffect, useState } from "react";
import { isSupabaseConfigured } from "@/lib/supabase";
import { fetchExpertById, fetchPlaceById } from "@/services/meditation/repositories/catalogRepository";
import type { MeditationExpert, MeditationPlace } from "@/services/meditation/types";
import { NOT_CONFIGURED_MESSAGE } from "@/stores/catalogStore";

type Loaded = {
  id: string;
  expert: MeditationExpert | null;
  linkedPlace: MeditationPlace | null;
  error: string | null;
};

/**
 * 전문가 상세를 받는다. 목록 데이터는 programs·degrees 등이 빈 가벼운 투영이라
 * 상세 화면은 반드시 fetchExpertById 로 다시 받는다 (웹과 같은 목록/상세 차이).
 * withLinkedPlace 면 연결된 명상지(centerPlaceId)도 받는다.
 */
export function useExpertDetail(expertId: string | undefined, withLinkedPlace = false) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!expertId || !isSupabaseConfigured) return;
    let cancelled = false;
    void (async () => {
      try {
        const expert = await fetchExpertById(expertId);
        let linkedPlace: MeditationPlace | null = null;
        if (expert?.centerPlaceId && withLinkedPlace) {
          linkedPlace = await fetchPlaceById(expert.centerPlaceId).catch(() => null);
        }
        if (!cancelled) setLoaded({ id: expertId, expert, linkedPlace, error: null });
      } catch {
        if (!cancelled) {
          setLoaded({
            id: expertId,
            expert: null,
            linkedPlace: null,
            error: "서버에서 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
          });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [expertId, withLinkedPlace, reloadKey]);

  if (!expertId) return { loading: false, expert: null, linkedPlace: null, error: null, reload: () => undefined };
  if (!isSupabaseConfigured) {
    return { loading: false, expert: null, linkedPlace: null, error: NOT_CONFIGURED_MESSAGE, reload: () => undefined };
  }
  const current = loaded?.id === expertId ? loaded : null;
  return {
    loading: current === null,
    expert: current?.expert ?? null,
    linkedPlace: current?.linkedPlace ?? null,
    error: current?.error ?? null,
    reload: () => {
      setLoaded(null);
      setReloadKey((k) => k + 1);
    },
  };
}
