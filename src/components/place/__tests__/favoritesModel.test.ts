import {
  favoriteCategoryCounts,
  favoritesEmptyMessage,
  filterFavorites,
  resolveFavoritePlaces,
} from "../favoritesModel";
import { FACILITY_ICON_KEYS } from "../FacilityIcon";
import { FACILITIES } from "@/data/facilities";
import type { MeditationPlace } from "@/services/meditation/types";

jest.mock("@/lib/supabase", () => ({ isSupabaseConfigured: false, getSupabase: jest.fn() }));
// FacilityIcon → useAccent → homeModeStore 가 AsyncStorage 를 쓴다
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

const place = (over: Partial<MeditationPlace>): MeditationPlace => ({
  id: "p",
  regionId: "KR-11",
  name: "장소",
  shortDescription: "",
  description: "",
  address: "",
  thumbnailUrl: "",
  hashtags: [],
  themes: [],
  hasTempleStay: false,
  duration: "",
  organization: { name: "" },
  externalLink: "",
  detailSections: [],
  ...over,
});

const temple = place({ id: "t", name: "산사", hasTempleStay: true });
const center = place({ id: "c", name: "도심 명상", venueKind: "명상센터" });

describe("찜 목록", () => {
  it("찜한 순서를 지키고 카탈로그에 없는 id 는 뺀다", () => {
    expect(resolveFavoritePlaces(["c", "gone", "t"], [temple, center]).map((p) => p.id)).toEqual(["c", "t"]);
  });
  it("카테고리 필터와 칩 숫자", () => {
    const places = [temple, center];
    expect(filterFavorites(places, "템플스테이").map((p) => p.id)).toEqual(["t"]);
    const counts = favoriteCategoryCounts(places);
    expect(counts.get("all")).toBe(2);
    expect(counts.get("템플스테이")).toBe(1);
  });
  it("빈 문구는 찜 자체가 없을 때와 카테고리에만 없을 때가 다르다", () => {
    expect(favoritesEmptyMessage(0)).toContain("하트를 눌러");
    expect(favoritesEmptyMessage(2)).toBe("이 카테고리에 찜한 장소가 아직 없어요.");
  });
});

describe("시설 아이콘", () => {
  it("카탈로그의 모든 시설 키에 아이콘이 있다 (웹과 같은 목록)", () => {
    const missing = FACILITIES.map((f) => f.key).filter((k) => !FACILITY_ICON_KEYS.includes(k));
    expect(missing).toEqual([]);
  });
});
