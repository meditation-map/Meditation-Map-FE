import { isHiddenValue, mapExpertDetail, mapExpertSummary, mapPlaceDetail, mapPlaceSummary } from "../mappers";

describe("숨김 판정 (Spring·DB 와 같은 규칙)", () => {
  it.each([true, "true", 1, "1"])("%p 는 숨김", (v) => {
    expect(isHiddenValue(v)).toBe(true);
  });
  it.each([false, "false", 0, undefined, null, ""])("%p 는 노출", (v) => {
    expect(isHiddenValue(v)).toBe(false);
  });
});

describe("mapPlaceDetail", () => {
  const row = (data: Record<string, unknown>) => ({ id: "p1", region_id: "KR-11", data });

  it("숨김 장소는 상세 직접 접근도 null", () => {
    expect(mapPlaceDetail(row({ name: "x", hidden: "true" }))).toBeNull();
  });

  it("행의 id·region_id 가 data 안의 값보다 우선한다", () => {
    const place = mapPlaceDetail(row({ id: "stale", regionId: "KR-99", name: "명상센터" }));
    expect(place?.id).toBe("p1");
    expect(place?.regionId).toBe("KR-11");
  });

  it("숨김 처리된 프로그램은 빼고, 나머지는 기간으로 상태를 다시 계산한다", () => {
    const place = mapPlaceDetail(
      row({
        name: "센터",
        programs: [
          { id: "a", title: "숨김", status: "ongoing", hidden: 1, imageUrl: "", bodyFromVenue: "", reviews: [] },
          { id: "b", title: "끝난 행사", kind: "event", startDate: "2000-01-01", endDate: "2000-01-02", status: "ongoing", imageUrl: "", bodyFromVenue: "", reviews: [] },
        ],
      })
    );
    expect(place?.programs?.map((p) => p.id)).toEqual(["b"]);
    expect(place?.programs?.[0].status).toBe("past");
  });

  it("좌표가 숫자가 아니면 undefined — 0 으로 채우지 않는다", () => {
    const place = mapPlaceDetail(row({ name: "x", lat: "37.5", lng: null }));
    expect(place?.lat).toBeUndefined();
    expect(place?.lng).toBeUndefined();
  });

  it("배열 필드가 없어도 빈 배열로 채운다 (화면이 .map 에서 죽지 않게)", () => {
    const place = mapPlaceDetail(row({ name: "x" }));
    expect(place?.hashtags).toEqual([]);
    expect(place?.detailSections).toEqual([]);
    expect(place?.organization).toEqual({ name: "" });
  });
});

describe("mapPlaceSummary (place_summaries 뷰 행)", () => {
  it("목록에는 무거운 배열을 비워서 내려 준다", () => {
    const place = mapPlaceSummary({ id: "p1", regionId: "KR-11", name: "a", viewCount: "12", rating: "4.50", hashtags: ["호흡"] });
    expect(place.viewCount).toBe(12);
    expect(place.rating).toBe(4.5);
    expect(place.programs).toEqual([]);
    expect(place.hashtags).toEqual(["호흡"]);
  });
});

describe("전문가", () => {
  it("숨김 전문가는 상세 null", () => {
    expect(mapExpertDetail({ id: "e1", data: { name: "a", hidden: true } })).toBeNull();
  });
  it("목록 행은 centerSummary 가 빈 문자열이면 키를 비운다", () => {
    const e = mapExpertSummary({ id: "e1", name: "a", centerSummary: "", regionIds: ["KR-11"] });
    expect(e.centerSummary).toBeUndefined();
    expect(e.regionIds).toEqual(["KR-11"]);
  });
});
