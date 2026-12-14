import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import MapScreen from "../MapScreen";
import { useCatalogStore } from "@/stores/catalogStore";
import type { MeditationPlace } from "@/services/meditation/types";

jest.mock("@/lib/supabase", () => ({ isSupabaseConfigured: false, getSupabase: jest.fn() }));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
jest.mock("react-native-safe-area-context", () => jest.requireActual("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  Stack: { Screen: () => null },
  useLocalSearchParams: jest.fn(() => ({})),
}));
jest.mock("expo-location", () => ({
  Accuracy: { Balanced: 3, High: 4 },
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: false })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: false })),
  getCurrentPositionAsync: jest.fn(),
  watchPositionAsync: jest.fn(),
}));
// 네이티브 지도는 jest 에서 돌릴 수 없다 — 마커를 캡션 텍스트로 그리는 가짜로 바꾼다
jest.mock("@mj-studio/react-native-naver-map", () => jest.requireActual("@/components/map/__testutils__/naverMapMock"));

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

beforeEach(() => {
  jest.clearAllMocks();
  useCatalogStore.setState({
    places: [
      place({ id: "a", name: "서울 명상원", regionId: "KR-11", lat: 37.5665, lng: 126.978, hashtags: ["호흡"] }),
      place({ id: "b", name: "부산 선원", regionId: "KR-26", lat: 35.1796, lng: 129.0756 }),
    ],
    regions: [
      { id: "KR-11", name: "서울특별시", slug: "seoul" },
      { id: "KR-26", name: "부산광역시", slug: "busan" },
    ],
    catalogReady: true,
    catalogError: null,
  });
});

describe("MapScreen", () => {
  it("마커를 누르면 피크 카드, 카드를 누르면 상세로 이동", async () => {
    await render(<MapScreen />);
    await fireEvent.press(screen.getByLabelText("marker:서울 명상원"));
    expect(screen.getByText("탭하여 상세 보기 →")).toBeTruthy();
    expect(screen.getByText("서울특별시 · 호흡")).toBeTruthy();

    await fireEvent.press(screen.getByLabelText("서울 명상원 상세 페이지로 이동"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/place/[placeId]", params: { placeId: "a" } });
    expect(screen.queryByText("탭하여 상세 보기 →")).toBeNull();
  });

  it("지역 칩을 고르면 그 지역 장소만 지도에 남는다", async () => {
    await render(<MapScreen />);
    expect(screen.getByLabelText("marker:서울 명상원")).toBeTruthy();
    await fireEvent.press(screen.getByText("부산광역시"));
    expect(screen.queryByLabelText("marker:서울 명상원")).toBeNull();
    expect(screen.getByLabelText("marker:부산 선원")).toBeTruthy();
  });

  it("유형 선택: 명상 전문가는 지역 전문가 목록으로", async () => {
    await render(<MapScreen />);
    await fireEvent.press(screen.getByText("부산광역시"));
    await fireEvent.press(screen.getByText("명상 전문가"));
    expect(router.push).toHaveBeenCalledWith({ pathname: "/region/[regionId]/experts", params: { regionId: "KR-26" } });
  });

  it("카탈로그 오류를 띄우고 죽지 않는다", async () => {
    useCatalogStore.setState({ places: [], catalogError: "서버(Supabase)가 아직 연결되지 않았어요." });
    await render(<MapScreen />);
    expect(screen.getByText("서버(Supabase)가 아직 연결되지 않았어요.")).toBeTruthy();
  });
});
