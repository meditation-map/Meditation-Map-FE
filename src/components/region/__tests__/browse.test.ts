import { KOREA_REGIONS } from "@/data/koreaRegions";
import type { MeditationExpert, MeditationPlace, Region } from "@/services/meditation/types";
import { expertsInRegion, lookupRegion, placesInRegion, visibleSlice } from "../browseLists";
import { KOREA_MAP_PATHS, KOREA_MAP_VIEWBOX } from "../koreaMapPaths";

const place = (id: string, regionId: string) => ({ id, regionId }) as MeditationPlace;
const expert = (id: string, regionIds: string[]) => ({ id, regionIds }) as MeditationExpert;

describe("지역별 장소·전문가 고르기 (웹 지역 화면과 같은 규칙)", () => {
  const places = [place("a", "KR-11"), place("b", "KR-26"), place("c", "KR-11")];
  const experts = [expert("x", ["KR-11", "KR-41"]), expert("y", ["KR-26"]), expert("z", [])];

  it("지역 id 로 장소를 고르고, all 이면 전부, 없으면 빈 목록", () => {
    expect(placesInRegion(places, "KR-11").map((p) => p.id)).toEqual(["a", "c"]);
    expect(placesInRegion(places, "all")).toHaveLength(3);
    expect(placesInRegion(places, "all")).not.toBe(places);
    expect(placesInRegion(places, undefined)).toEqual([]);
  });

  it("전문가는 활동 지역 중 하나라도 맞으면 포함", () => {
    expect(expertsInRegion(experts, "KR-41").map((e) => e.id)).toEqual(["x"]);
    expect(expertsInRegion(experts, "KR-26").map((e) => e.id)).toEqual(["y"]);
    expect(expertsInRegion(experts, "all")).toHaveLength(3);
    expect(expertsInRegion(experts, undefined)).toEqual([]);
  });

  it("무한 스크롤: 페이지 수만큼 보이고 남은 게 있는지 알려 준다", () => {
    const items = Array.from({ length: 25 }, (_, i) => i);
    expect(visibleSlice(items, 1, 10)).toEqual({ visible: items.slice(0, 10), hasMore: true });
    expect(visibleSlice(items, 3, 10)).toEqual({ visible: items, hasMore: false });
    expect(visibleSlice([], 1, 10)).toEqual({ visible: [], hasMore: false });
  });
});

describe("라우트 regionId 찾기", () => {
  const regions: Region[] = [{ id: "KR-11", name: "서울", slug: "seoul" }];

  it("카탈로그 로딩 중엔 '찾지 못함' 대신 로딩", () => {
    expect(lookupRegion([], "KR-11", false)).toEqual({ status: "loading" });
  });

  it("있으면 찾고, 로딩이 끝났는데 없으면 missing", () => {
    expect(lookupRegion(regions, "KR-11", true)).toEqual({ status: "found", region: regions[0] });
    expect(lookupRegion(regions, "KR-99", true)).toEqual({ status: "missing" });
    expect(lookupRegion(regions, undefined, false)).toEqual({ status: "missing" });
  });

  it("all 은 카탈로그 없이도 '전체'", () => {
    expect(lookupRegion([], "all", false)).toEqual({
      status: "found",
      region: { id: "all", name: "전체", slug: "all" },
    });
  });
});

describe("시·도 지도 경로 데이터", () => {
  it("koreaRegions 의 17개 시·도가 모두 한 번씩 그려진다", () => {
    const ids = KOREA_MAP_PATHS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(KOREA_REGIONS.map((r) => r.id).sort());
  });

  it("광역시는 둘러싼 도보다 뒤에 그려져 위에서 눌린다", () => {
    const order = (id: string) => KOREA_MAP_PATHS.findIndex((p) => p.id === id);
    expect(order("KR-11")).toBeGreaterThan(order("KR-41")); // 서울 > 경기
    expect(order("KR-30")).toBeGreaterThan(order("KR-44")); // 대전 > 충남
    expect(order("KR-50")).toBeGreaterThan(order("KR-44")); // 세종 > 충남
  });

  it("경로는 비어 있지 않고 viewBox 는 양수 크기", () => {
    for (const p of KOREA_MAP_PATHS) expect(p.d.length).toBeGreaterThan(50);
    expect(KOREA_MAP_VIEWBOX.width).toBeGreaterThan(0);
    expect(KOREA_MAP_VIEWBOX.height).toBeGreaterThan(0);
  });
});
