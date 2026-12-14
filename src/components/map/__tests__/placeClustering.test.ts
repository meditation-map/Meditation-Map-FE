import {
  buildMapMarkers,
  clusterIndices,
  clusterLabel,
  clusterThresholdPx,
  nextClusterZoom,
  placesInRegion,
  projectToPixel,
  regionForPlaces,
} from "../placeClustering";
import { peekRatingLine, peekSubline, resolvePeekPlace } from "../peekCardModel";
import type { MeditationPlace } from "@/services/meditation/types";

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

// 서울 시청 근처 두 곳(약 100m) + 부산 한 곳
const a = place({ id: "a", name: "가", lat: 37.5665, lng: 126.978 });
const b = place({ id: "b", name: "나", lat: 37.5674, lng: 126.979 });
const busan = place({ id: "c", name: "다", regionId: "KR-26", lat: 35.1796, lng: 129.0756 });

describe("clusterThresholdPx (웹과 같은 줌 구간)", () => {
  it.each([
    [7, 100],
    [9, 100],
    [10, 72],
    [11, 72],
    [13, 48],
    [14, 0],
    [18, 0],
  ])("zoom %i → %ipx", (zoom, px) => {
    expect(clusterThresholdPx(zoom)).toBe(px);
  });
});

describe("projectToPixel", () => {
  it("줌이 1 오르면 픽셀 거리가 두 배", () => {
    const d = (z: number) => {
      const p = projectToPixel({ lat: 37.5665, lng: 126.978 }, z);
      const q = projectToPixel({ lat: 37.5765, lng: 126.988 }, z);
      return Math.hypot(p.x - q.x, p.y - q.y);
    };
    expect(d(12) / d(11)).toBeCloseTo(2, 6);
  });

  it("북쪽일수록 y 가 작다", () => {
    expect(projectToPixel({ lat: 38, lng: 127 }, 10).y).toBeLessThan(projectToPixel({ lat: 35, lng: 127 }, 10).y);
  });
});

describe("clusterIndices", () => {
  it("거리 안에서 사슬처럼 이어진 점은 한 묶음", () => {
    const groups = clusterIndices(
      [
        { x: 0, y: 0 },
        { x: 40, y: 0 },
        { x: 80, y: 0 },
        { x: 500, y: 0 },
      ],
      48
    );
    expect(groups.map((g) => [...g].sort())).toEqual([[0, 1, 2], [3]]);
  });

  it("threshold 0 이면 완전히 겹친 점만 묶는다", () => {
    expect(clusterIndices([{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }], 0)).toHaveLength(2);
  });
});

describe("buildMapMarkers", () => {
  it("낮은 줌에서는 가까운 장소가 하나의 묶음이 되고 좌표는 평균", () => {
    const markers = buildMapMarkers([a, b, busan], 11);
    const cluster = markers.find((m) => m.kind === "cluster");
    expect(cluster).toMatchObject({ kind: "cluster", count: 2, placeIds: ["a", "b"] });
    expect(cluster!.lat).toBeCloseTo((a.lat! + b.lat!) / 2, 6);
    expect(markers.filter((m) => m.kind === "place").map((m) => m.kind === "place" && m.placeId)).toEqual(["c"]);
  });

  it("높은 줌(14+)에서는 모두 낱개 마커", () => {
    const markers = buildMapMarkers([a, b, busan], 16);
    expect(markers.every((m) => m.kind === "place")).toBe(true);
    expect(markers).toHaveLength(3);
  });

  it("저장 좌표가 없으면 지역 근사 좌표로라도 마커를 만든다", () => {
    const noCoord = place({ id: "x", regionId: "KR-11", address: "서울" });
    const [m] = buildMapMarkers([noCoord], 16);
    expect(m!.kind).toBe("place");
    expect(Number.isFinite(m!.lat) && Number.isFinite(m!.lng)).toBe(true);
  });

  it("빈 목록이면 마커 없음", () => {
    expect(buildMapMarkers([], 11)).toEqual([]);
  });

  it("묶음 key 는 구성원이 같으면 순서와 무관하게 같다 (마커 재사용)", () => {
    const k1 = buildMapMarkers([a, b], 8)[0]!.key;
    const k2 = buildMapMarkers([b, a], 8)[0]!.key;
    expect(k1).toBe(k2);
  });
});

describe("묶음 보조 함수", () => {
  it("99 를 넘으면 99+", () => {
    expect(clusterLabel(5)).toBe("5");
    expect(clusterLabel(100)).toBe("99+");
  });
  it("두 단계 확대, 최대 19", () => {
    expect(nextClusterZoom(11)).toBe(13);
    expect(nextClusterZoom(18)).toBe(19);
  });
});

describe("regionForPlaces", () => {
  it("모든 장소를 포함하고 여백을 둔다", () => {
    const r = regionForPlaces([a, busan], 0.2)!;
    expect(r.latitude).toBeLessThan(busan.lat!);
    expect(r.latitude + r.latitudeDelta).toBeGreaterThan(a.lat!);
    expect(r.longitude).toBeLessThan(a.lng!);
    expect(r.longitude + r.longitudeDelta).toBeGreaterThan(busan.lng!);
  });
  it("한 곳뿐이어도 최소 범위를 둔다", () => {
    const r = regionForPlaces([a], 0, 0.02)!;
    expect(r.latitudeDelta).toBeCloseTo(0.02);
    expect(r.latitude + r.latitudeDelta / 2).toBeCloseTo(a.lat!);
  });
  it("빈 목록이면 null", () => {
    expect(regionForPlaces([])).toBeNull();
  });
});

describe("placesInRegion", () => {
  it("all 이면 전체, 아니면 해당 지역만", () => {
    expect(placesInRegion([a, busan], "all")).toHaveLength(2);
    expect(placesInRegion([a, busan], "KR-26").map((p) => p.id)).toEqual(["c"]);
  });
});

describe("피크 카드 문구 (웹 MapPlacePeekCard)", () => {
  it("지역 · 첫 해시태그, 없으면 장소 유형", () => {
    expect(peekSubline(place({ hashtags: ["호흡", "걷기"] }), "서울특별시")).toBe("서울특별시 · 호흡");
    expect(peekSubline(place({ venueKind: "명상센터" }), undefined)).toBe("명상센터");
    expect(peekSubline(place({}), "부산")).toBe("부산 · 명상지");
  });
  it("별점·후기 줄", () => {
    expect(peekRatingLine({ rating: 4.25, reviewCount: 12 })).toBe("★ 4.3 · 후기 12");
    expect(peekRatingLine({ reviewCount: 3 })).toBe("후기 3");
    expect(peekRatingLine({ rating: 5 })).toBe("★ 5.0");
    expect(peekRatingLine({ reviewCount: 0 })).toBeNull();
    expect(peekRatingLine({})).toBeNull();
  });
  it("선택한 장소가 현재 목록에 없으면 카드를 닫는다", () => {
    expect(resolvePeekPlace([a, b], "b")?.id).toBe("b");
    expect(resolvePeekPlace([a], "c")).toBeUndefined();
    expect(resolvePeekPlace([a], null)).toBeUndefined();
  });
});
