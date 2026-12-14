/* eslint-disable @typescript-eslint/no-require-imports -- jest.resetModules 뒤 모듈을 새로 불러와 "앱 재시작"을 재현한다 */
const mockStore = new Map<string, string>();
let mockRelease: (() => void) | null = null;

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k: string) => mockStore.get(k) ?? null),
    // 쓰기를 일부러 붙잡아 둔다 — 저장 완료 전에 읽는 상황 재현
    setItem: jest.fn(
      (k: string, v: string) =>
        new Promise<void>((resolve) => {
          mockRelease = () => {
            mockStore.set(k, v);
            resolve();
          };
        })
    ),
  },
}));

describe("landingPreference", () => {
  beforeEach(() => {
    jest.resetModules();
    mockStore.clear();
    mockRelease = null;
  });

  it("처음에는 랜딩을 보여 준다", async () => {
    const { hasDismissedLanding } = require("../landingPreference") as typeof import("../landingPreference");
    expect(await hasDismissedLanding()).toBe(false);
  });

  it("dismiss 직후 저장이 끝나기 전에 읽어도 이미 닫힌 것으로 본다", async () => {
    const { dismissLanding, hasDismissedLanding } = require("../landingPreference") as typeof import("../landingPreference");
    const pending = dismissLanding();
    expect(await hasDismissedLanding()).toBe(true);
    mockRelease?.();
    await pending;
  });

  it("앱을 다시 켜도(모듈 새로 로드) 저장된 값으로 닫힌 상태", async () => {
    mockStore.set("mm-landing-dismissed", "1");
    const { hasDismissedLanding } = require("../landingPreference") as typeof import("../landingPreference");
    expect(await hasDismissedLanding()).toBe(true);
  });
});
