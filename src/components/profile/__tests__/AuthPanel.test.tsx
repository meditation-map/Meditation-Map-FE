import { fireEvent, render, screen } from "@testing-library/react-native";
import AuthPanel from "../AuthPanel";
import { useToastStore } from "@/stores/toastStore";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
jest.mock("@/lib/supabase", () => ({ isSupabaseConfigured: false, getSupabase: jest.fn() }));

describe("AuthPanel (로그아웃 상태 마이 탭)", () => {
  // 토스트가 닫힘 타이머를 걸므로 가짜 타이머로 돌리고 끝나면 비운다
  beforeEach(() => {
    jest.useFakeTimers();
    useToastStore.setState({ toasts: [] });
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  const toasts = () => useToastStore.getState().toasts.map((t) => t.message);

  it("시안대로 소셜 로그인만 있고 이메일 입력은 없다", async () => {
    await render(<AuthPanel />);
    expect(screen.getByLabelText("카카오로 시작하기")).toBeTruthy();
    expect(screen.getByLabelText("네이버로 계속하기")).toBeTruthy();
    expect(screen.queryByLabelText("Apple로 계속하기")).toBeNull();
    expect(screen.getByLabelText("Google로 계속하기")).toBeTruthy();
    expect(screen.queryByPlaceholderText("이메일")).toBeNull();
  });

  it("서버 미연결이면 로그인 시도 시 안내 토스트", async () => {
    await render(<AuthPanel />);
    expect(screen.getByText("서버가 아직 연결되지 않아 로그인할 수 없어요.")).toBeTruthy();
    await fireEvent.press(screen.getByLabelText("카카오로 시작하기"));
    expect(toasts()).toContain("지금은 이용할 수 없어요. 잠시 후 다시 시도해 주세요.");
  });

  it("네이버도 서버 미연결이면 안내 토스트", async () => {
    await render(<AuthPanel />);
    await fireEvent.press(screen.getByLabelText("네이버로 계속하기"));
    expect(toasts()).toContain("지금은 이용할 수 없어요. 잠시 후 다시 시도해 주세요.");
  });
});
