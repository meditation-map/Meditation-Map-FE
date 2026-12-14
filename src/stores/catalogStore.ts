import { create } from "zustand";
import { isSupabaseConfigured } from "@/lib/supabase";
import {
  fetchExperts,
  fetchInterests,
  fetchPlaces,
  fetchRegions,
  type InterestDto,
} from "@/services/meditation/repositories/catalogRepository";
import type { MeditationExpert, MeditationPlace, Region } from "@/services/meditation/types";

export type { InterestDto };

interface CatalogState {
  places: MeditationPlace[];
  regions: Region[];
  experts: MeditationExpert[];
  /** 관리자가 관리하는 관심사(주제). 온보딩 카드와 칩 목록이 같이 씁니다. */
  interests: InterestDto[];
  catalogReady: boolean;
  /** 카탈로그 요청 실패 시 안내 문구 */
  catalogError: string | null;
  hydrate: () => Promise<void>;
  clearCatalogError: () => void;
}

async function fetchOrMark<T>(fn: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false }> {
  try {
    return { ok: true, value: await fn() };
  } catch {
    return { ok: false };
  }
}

export const NOT_CONFIGURED_MESSAGE =
  "서버(Supabase)가 아직 연결되지 않았어요. .env 에 EXPO_PUBLIC_SUPABASE_URL·EXPO_PUBLIC_SUPABASE_ANON_KEY 를 넣어 주세요.";

export const useCatalogStore = create<CatalogState>((set) => ({
  places: [],
  regions: [],
  experts: [],
  interests: [],
  catalogReady: false,
  catalogError: null,
  clearCatalogError: () => set({ catalogError: null }),
  hydrate: async () => {
    if (!isSupabaseConfigured) {
      set({ places: [], regions: [], experts: [], interests: [], catalogReady: true, catalogError: NOT_CONFIGURED_MESSAGE });
      return;
    }
    set({ catalogReady: false, catalogError: null });
    const [p, r, e, c] = await Promise.all([
      fetchOrMark(fetchPlaces),
      fetchOrMark(fetchRegions),
      fetchOrMark(fetchExperts),
      fetchOrMark(fetchInterests),
    ]);
    const hadError = !p.ok || !r.ok || !e.ok || !c.ok;
    set({
      places: p.ok ? p.value : [],
      regions: r.ok ? r.value : [],
      experts: e.ok ? e.value : [],
      interests: c.ok ? c.value : [],
      catalogReady: true,
      catalogError: hadError ? "서버에서 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." : null,
    });
  },
}));
