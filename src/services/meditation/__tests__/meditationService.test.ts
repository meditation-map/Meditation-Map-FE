import { applyFilters, paginate, sortPlaces } from "../meditationService";
import type { MeditationPlace } from "../types";

jest.mock("@/lib/supabase", () => ({ isSupabaseConfigured: false, getSupabase: jest.fn() }));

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

const base = { tags: [], keyword: "", sortBy: "recommend" as const, category: "all" as const };

describe("applyFilters (웹과 같은 규칙)", () => {
  const temple = place({ id: "t", name: "산사", hasTempleStay: true, hashtags: ["걷기"] });
  const yoga = place({ id: "y", name: "요가원", hashtags: ["요가"] });
  const center = place({ id: "c", name: "도심 명상", hashtags: ["호흡"], address: "서울 중구" });

  it("템플스테이 카테고리", () => {
    expect(applyFilters([temple, yoga, center], { ...base, category: "템플스테이" }).map((p) => p.id)).toEqual(["t"]);
  });

  it("힐링명상은 요가센터만 뺀다", () => {
    expect(applyFilters([temple, yoga, center], { ...base, category: "힐링명상" }).map((p) => p.id)).toEqual(["t", "c"]);
  });

  it("키워드는 공백으로 나눈 모든 단어가 들어 있어야 한다", () => {
    expect(applyFilters([temple, center], { ...base, keyword: "서울 명상" }).map((p) => p.id)).toEqual(["c"]);
    expect(applyFilters([temple, center], { ...base, keyword: "서울 산사" })).toEqual([]);
  });

  it("태그는 하나라도 맞으면 통과", () => {
    expect(applyFilters([temple, center], { ...base, tags: ["호흡", "없는태그"] }).map((p) => p.id)).toEqual(["c"]);
  });
});

describe("sortPlaces / paginate", () => {
  it("이름순은 한글 정렬", () => {
    const sorted = sortPlaces([place({ id: "b", name: "하늘" }), place({ id: "a", name: "가람" })], "name");
    expect(sorted.map((p) => p.id)).toEqual(["a", "b"]);
  });
  it("범위를 넘는 페이지는 마지막 페이지로", () => {
    const r = paginate([1, 2, 3, 4, 5], 9, 2);
    expect(r.page).toBe(3);
    expect(r.items).toEqual([5]);
    expect(r.totalPages).toBe(3);
  });
});
