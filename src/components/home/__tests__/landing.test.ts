// jest.mock 은 import 보다 먼저 끌어올려지므로 게이트 모듈은 아래 landingPreference 목을 본다
import { __resetLandingGateForTest, decideGate, isLandingDismissed, markLandingDismissed } from "../landingGate";

const mockHas = jest.fn<Promise<boolean>, []>();
const mockDismiss = jest.fn();
jest.mock("@/stores/landingPreference", () => ({
  hasDismissedLanding: () => mockHas(),
  dismissLanding: () => mockDismiss(),
}));

describe("홈 진입 게이트 (웹 GuestLandingGate)", () => {
  beforeEach(() => {
    __resetLandingGateForTest();
    mockHas.mockReset();
    mockDismiss.mockReset();
  });

  it("세션 확인 전에는 판단을 보류한다", () => {
    expect(decideGate(false, false, false)).toBe("pending");
    expect(decideGate(false, true, true)).toBe("pending");
  });

  it("로그인했으면 저장소와 상관없이 홈", () => {
    expect(decideGate(true, true, null)).toBe("home");
    expect(decideGate(true, true, false)).toBe("home");
  });

  it("비로그인: 저장소를 읽기 전엔 보류, 지나친 적 없으면 랜딩, 있으면 홈", () => {
    expect(decideGate(true, false, null)).toBe("pending");
    expect(decideGate(true, false, false)).toBe("welcome");
    expect(decideGate(true, false, true)).toBe("home");
  });

  it("저장소 값을 그대로 돌려준다", async () => {
    mockHas.mockResolvedValueOnce(false);
    await expect(isLandingDismissed()).resolves.toBe(false);
    mockHas.mockResolvedValueOnce(true);
    await expect(isLandingDismissed()).resolves.toBe(true);
  });

  it("둘러보기를 누른 직후엔 저장이 끝나기 전이어도 다시 랜딩으로 보내지 않는다", async () => {
    mockHas.mockResolvedValue(false); // 아직 기기 저장소에 안 써진 상황
    markLandingDismissed();
    expect(mockDismiss).toHaveBeenCalledTimes(1);
    await expect(isLandingDismissed()).resolves.toBe(true);
    expect(mockHas).not.toHaveBeenCalled();
  });
});
