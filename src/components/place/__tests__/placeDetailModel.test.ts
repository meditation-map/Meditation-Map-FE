import {
  exactPlaceCoord,
  findNoticeSection,
  initialProgramSelection,
  naverMapSearchUrl,
  paginateReviews,
  programCountSubline,
  programGalleryUrls,
  programTitlePrefix,
  reviewPreview,
  reviewsSubtitle,
  splitPrograms,
  venueLabel,
} from "../placeDetailModel";
import type { PlaceProgram } from "@/services/meditation/types";

const prog = (over: Partial<PlaceProgram>): PlaceProgram => ({
  id: "x",
  title: "프로그램",
  status: "ongoing",
  imageUrl: "",
  bodyFromVenue: "",
  reviews: [],
  ...over,
});

const on1 = prog({ id: "on1" });
const on2 = prog({ id: "on2" });
const past1 = prog({ id: "past1", status: "past" });

describe("프로그램 묶음", () => {
  it("진행 중/지난으로 나눈다", () => {
    const { ongoing, past } = splitPrograms([on1, past1, on2]);
    expect(ongoing.map((p) => p.id)).toEqual(["on1", "on2"]);
    expect(past.map((p) => p.id)).toEqual(["past1"]);
  });
  it("개수 줄 — 없는 쪽은 뺀다", () => {
    expect(programCountSubline([on1, on2, past1])).toBe("진행 중 2 · 지난 1");
    expect(programCountSubline([past1])).toBe("지난 1");
    expect(programCountSubline(undefined)).toBe("");
  });
  it("장소 유형 라벨", () => {
    expect(venueLabel({ venueKind: "명상센터" })).toBe("명상센터");
    expect(venueLabel({})).toBe("명상지");
  });
  it("제목 머리말", () => {
    expect(programTitlePrefix({ kind: "event" })).toBe("행사 · ");
    expect(programTitlePrefix({ kind: "program" })).toBe("프로그램 · ");
    expect(programTitlePrefix({})).toBe("");
  });
});

describe("initialProgramSelection (웹 모달 열릴 때 규칙)", () => {
  it("지정한 프로그램이 있으면 그 탭·프로그램", () => {
    expect(initialProgramSelection([on1, past1], "past1")).toEqual({ tab: "past", selectedId: "past1" });
  });
  it("지정이 없거나 모르는 id 면 진행 중 첫 번째", () => {
    expect(initialProgramSelection([past1, on2, on1], "nope")).toEqual({ tab: "ongoing", selectedId: "on2" });
  });
  it("진행 중이 없으면 지난 첫 번째", () => {
    expect(initialProgramSelection([past1])).toEqual({ tab: "past", selectedId: "past1" });
  });
  it("프로그램이 없으면 선택 없음", () => {
    expect(initialProgramSelection([])).toEqual({ tab: "ongoing", selectedId: null });
  });
});

describe("programGalleryUrls", () => {
  it("대표 사진 다음 추가 사진, 중복·빈 값 제거", () => {
    expect(programGalleryUrls({ imageUrl: "a", imageUrls: ["b", "a", " ", "c"] })).toEqual(["a", "b", "c"]);
    expect(programGalleryUrls({ imageUrl: "", imageUrls: undefined })).toEqual([]);
    expect(programGalleryUrls(null)).toEqual([]);
  });
});

describe("후기", () => {
  const reviews = Array.from({ length: 12 }, (_, i) => ({ author: `r${i}`, body: "" }));
  it("미리보기는 2건 + 남은 수", () => {
    const { shown, more } = reviewPreview(reviews);
    expect(shown.map((r) => r.author)).toEqual(["r0", "r1"]);
    expect(more).toBe(10);
    expect(reviewPreview(reviews.slice(0, 1)).more).toBe(0);
  });
  it("5건씩 페이지, 범위를 넘으면 끝 페이지", () => {
    const p3 = paginateReviews(reviews, 3);
    expect(p3).toMatchObject({ count: 12, totalPages: 3, page: 3, start: 10 });
    expect(p3.items.map((r) => r.author)).toEqual(["r10", "r11"]);
    expect(paginateReviews(reviews, 99).page).toBe(3);
    expect(paginateReviews(reviews, 0).page).toBe(1);
    expect(paginateReviews([], 2)).toMatchObject({ totalPages: 0, page: 1, items: [] });
  });
  it("시트 부제", () => {
    expect(reviewsSubtitle(0, 0)).toBe("등록된 후기가 없어요.");
    expect(reviewsSubtitle(3, 1)).toBe("총 3건");
    expect(reviewsSubtitle(12, 3)).toBe("총 12건 · 5건씩 보기");
  });
});

describe("상세 기타", () => {
  it("유의사항 섹션 찾기", () => {
    expect(
      findNoticeSection({ detailSections: [{ title: "소개", body: "x" }, { title: "이용 유의사항", body: "y" }] })?.body
    ).toBe("y");
    expect(findNoticeSection({ detailSections: [] })).toBeUndefined();
  });
  it("저장 좌표가 있을 때만 정확 좌표", () => {
    expect(exactPlaceCoord({ lat: 37.5, lng: 127 })).toEqual({ latitude: 37.5, longitude: 127 });
    expect(exactPlaceCoord({ lat: 37.5 })).toBeNull();
    expect(exactPlaceCoord({})).toBeNull();
  });
  it("네이버 지도 검색 링크는 주소를 인코딩", () => {
    expect(naverMapSearchUrl("서울 중구 1")).toBe(
      "https://map.naver.com/v5/search/%EC%84%9C%EC%9A%B8%20%EC%A4%91%EA%B5%AC%201"
    );
  });
});
