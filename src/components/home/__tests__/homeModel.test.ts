import {
  countNearby,
  pickProgramHighlights,
  placeDiscipline,
  placesForMode,
  plainSummary,
  shortAddress,
  topThemes,
  type ProgramHighlight,
} from "@/components/home/homeModel";
import type { PlaceProgram } from "@/services/meditation/types";

const p = (name: string, themes: string[] = [], extra: object = {}) => ({ name, themes, hashtags: [] as string[], ...extra });

describe("요가 / 명상 구분", () => {
  it("관리자 지정이 우선, 없으면 요가 말이 있으면 요가", () => {
    expect(placeDiscipline(p("한강 루프탑", ["빈야사"]))).toBe("yoga");
    expect(placeDiscipline(p("월정사 템플스테이", ["숲 명상"]))).toBe("meditation");
    expect(placeDiscipline(p("요가원", [], { discipline: "meditation" }))).toBe("meditation");
  });
  it("숨김 장소는 빼고 모드별로", () => {
    const list = [p("하타 요가원"), p("명상센터"), p("숨김 요가", [], { hidden: true })];
    expect(placesForMode(list, "yoga").map((x) => x.name)).toEqual(["하타 요가원"]);
  });
});

it("테마는 많이 쓰인 순", () => {
  expect(topThemes([{ themes: ["숲 명상", "#다도"] }, { themes: ["숲 명상"] }, { themes: ["", "걷기 명상"] }])).toEqual([
    "숲 명상",
    "걷기 명상",
    "다도",
  ]);
});

it("내 주변 5km 안 장소 수 (좌표 없는 곳 제외)", () => {
  const me = { lat: 37.5665, lng: 126.978 };
  expect(countNearby([{ lat: 37.57, lng: 126.98 }, { lat: 35.1, lng: 129.0 }, { lat: undefined, lng: undefined }], me)).toBe(1);
});

it("추천 프로그램: 진행 중·공개만, 사진·가격 있는 것 먼저", () => {
  const prog = (id: string, o: Partial<PlaceProgram>): ProgramHighlight => ({
    placeId: id, placeName: id, regionId: "KR-11", address: "",
    program: { id, title: id, status: "ongoing", imageUrl: "", bodyFromVenue: "", reviews: [], ...o },
  });
  const out = pickProgramHighlights([
    prog("a", {}),
    prog("b", { imageUrl: "x", price: 1000 }),
    prog("c", { status: "past", imageUrl: "x" }),
    prog("d", { imageUrl: "x" }),
    prog("e", { hidden: true, imageUrl: "x" }),
  ]);
  expect(out.map((o) => o.placeId)).toEqual(["b", "d", "a"]);
});

it("요약·주소 줄이기", () => {
  expect(plainSummary("## 소개\n\n**숲**에서 [걷기](http://x) 명상\n\n둘째 문단")).toBe("소개");
  expect(shortAddress("서울 마포구 연남동 123-4")).toBe("서울 마포구 연남동");
});
