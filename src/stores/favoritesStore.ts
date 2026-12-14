/**
 * 찜(즐겨찾기). 기기에 먼저 저장하고, 로그인 상태면 서버(favorite_places)와 맞춘다 — 웹과 같은 동작.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { useAuthStore } from "@/stores/authStore";

const STORAGE_KEY = "meditation-favorites";

const save = (ids: string[]) => {
  void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(ids)).catch(() => undefined);
};

const canSync = () => isSupabaseConfigured && useAuthStore.getState().isAuthenticated();

interface FavoritesStoreState {
  favorites: string[];
  loaded: boolean;
  load: () => Promise<void>;
  toggleFavorite: (placeId: string) => void;
  isFavorite: (placeId: string) => boolean;
  replaceAll: (placeIds: string[]) => void;
  pullFromServer: () => Promise<void>;
  pushToServer: (placeIds: string[]) => Promise<void>;
}

export const useFavoritesStore = create<FavoritesStoreState>((set, get) => ({
  favorites: [],
  loaded: false,
  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      set({ favorites: Array.isArray(parsed) ? parsed.map(String) : [], loaded: true });
    } catch {
      set({ loaded: true });
    }
  },
  replaceAll: (placeIds) => {
    const next = [...new Set(placeIds)];
    save(next);
    set({ favorites: next });
  },
  pullFromServer: async () => {
    if (!canSync()) return;
    try {
      const { data, error } = await getSupabase()
        .from("favorite_places")
        .select("place_id")
        .order("created_at");
      if (error) return;
      const next = (data ?? []).map((r) => String(r.place_id));
      save(next);
      set({ favorites: next });
    } catch {
      // 무시
    }
  },
  pushToServer: async (placeIds) => {
    if (!canSync()) return;
    try {
      const { data, error } = await getSupabase().rpc("replace_my_favorites", { place_ids: placeIds });
      if (error) return;
      const next = Array.isArray(data) ? data.map(String) : placeIds;
      save(next);
      set({ favorites: next });
    } catch {
      // 무시
    }
  },
  toggleFavorite: (placeId) => {
    const current = get().favorites;
    const next = current.includes(placeId) ? current.filter((id) => id !== placeId) : [...current, placeId];
    save(next);
    set({ favorites: next });
    if (canSync()) void get().pushToServer(next);
  },
  isFavorite: (placeId) => get().favorites.includes(placeId),
}));
