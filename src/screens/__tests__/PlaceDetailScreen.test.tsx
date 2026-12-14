import { fireEvent, render, screen } from "@testing-library/react-native";
import PlaceDetailScreen from "../PlaceDetailScreen";
import { fetchPlaceById, recordPlaceView } from "@/services/meditation/repositories/catalogRepository";
import type { MeditationPlace } from "@/services/meditation/types";

jest.mock("@/lib/supabase", () => ({ isSupabaseConfigured: true, getSupabase: jest.fn() }));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
jest.mock("react-native-safe-area-context", () => jest.requireActual("react-native-safe-area-context/jest/mock").default);
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  Stack: { Screen: () => null },
  useLocalSearchParams: jest.fn(() => ({ placeId: "a" })),
}));
// 네이티브 지도는 jest 에서 돌릴 수 없다 — 마커를 캡션 텍스트로 그리는 가짜로 바꾼다
jest.mock("@mj-studio/react-native-naver-map", () => jest.requireActual("@/components/map/__testutils__/naverMapMock"));
jest.mock("@/services/meditation/repositories/catalogRepository", () => ({
  fetchPlaceById: jest.fn(),
  recordPlaceView: jest.fn(async () => undefined),
}));

const detail: MeditationPlace = {
  id: "a",
  regionId: "KR-11",
  name: "서울 명상원",
  shortDescription: "도심 속 쉼",
  description: "",
  address: "서울 중구 세종대로 110",
  lat: 37.5665,
  lng: 126.978,
  thumbnailUrl: "https://example.com/t.jpg",
  photos: ["https://example.com/1.jpg", "https://example.com/2.jpg"],
  hashtags: [],
  themes: [],
  hasTempleStay: false,
  duration: "",
  organization: { name: "" },
  externalLink: "",
  detailSections: [{ title: "유의사항", body: "실내 정숙" }],
  facilities: ["wifi", "parking"],
  programs: [
    {
      id: "pg1",
      title: "아침 호흡",
      status: "ongoing",
      imageUrl: "https://example.com/p.jpg",
      bodyFromVenue: "매일 아침",
      reviews: [{ author: "김", body: "좋아요", rating: 5 }],
    },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe("PlaceDetailScreen", () => {
  it("상세를 fetchPlaceById 로 받아 그리고 조회수는 한 번만 올린다", async () => {
    (fetchPlaceById as jest.Mock).mockResolvedValue(detail);
    await render(<PlaceDetailScreen />);
    expect(await screen.findByLabelText("뒤로 가기")).toBeTruthy();
    expect(screen.getAllByText("서울 명상원").length).toBeGreaterThan(0);
    expect(fetchPlaceById).toHaveBeenCalledWith("a");
    expect(recordPlaceView).toHaveBeenCalledTimes(1);
    expect(recordPlaceView).toHaveBeenCalledWith("a");
    expect(screen.getByText("진행 중 1")).toBeTruthy();
    expect(screen.getByText("Wi-Fi")).toBeTruthy();
    expect(screen.getByTestId("naver-map")).toBeTruthy();

    await fireEvent.press(screen.getByText("유의사항"));
    expect(screen.getByText("실내 정숙")).toBeTruthy();
  });

  it("프로그램 사진을 누르면 프로그램 모달이 열린다", async () => {
    (fetchPlaceById as jest.Mock).mockResolvedValue(detail);
    await render(<PlaceDetailScreen />);
    await fireEvent.press(await screen.findByLabelText("아침 호흡 프로그램 보기"));
    expect(screen.getByText("프로그램 후기")).toBeTruthy();
    expect(screen.getByText("전체 후기 보기 · 1건")).toBeTruthy();
  });

  it("없는 장소면 404 안내, 조회수는 올리지 않는다", async () => {
    (fetchPlaceById as jest.Mock).mockResolvedValue(null);
    await render(<PlaceDetailScreen />);
    expect(await screen.findByText("404")).toBeTruthy();
    expect(recordPlaceView).not.toHaveBeenCalled();
  });
});
