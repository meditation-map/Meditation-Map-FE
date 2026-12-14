import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { EMPTY_AGREEMENT, type TermsAgreement } from "@/components/profile/terms";
import TermsStep from "@/components/signup/TermsStep";

jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
// 포인트 색(useAccent)이 요가/명상 모드 스토어를 읽는다 — 그 스토어가 AsyncStorage 에 저장한다
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

function Harness({ onNext }: { onNext: () => void }) {
  const [agreed, setAgreed] = useState<TermsAgreement>(EMPTY_AGREEMENT);
  return <TermsStep agreed={agreed} onChange={setAgreed} onNext={onNext} />;
}

describe("TermsStep (가입 1/4)", () => {
  it("필수 약관을 모두 켜야 '동의하고 계속'이 눌린다", async () => {
    const onNext = jest.fn();
    await render(<Harness onNext={onNext} />);
    expect(screen.getByText("1/4")).toBeTruthy();

    await fireEvent.press(screen.getByText("동의하고 계속"));
    expect(onNext).not.toHaveBeenCalled();

    for (const label of ["필수 서비스 이용약관", "필수 개인정보 수집 및 이용 동의", "필수 위치기반서비스 이용약관"]) {
      await fireEvent.press(screen.getByLabelText(label));
    }
    await fireEvent.press(screen.getByText("동의하고 계속"));
    expect(onNext).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByLabelText("필수 만 14세 이상 확인"));
    await fireEvent.press(screen.getByText("동의하고 계속"));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it("전체 동의하기는 선택 항목까지 한 번에 켠다", async () => {
    await render(<Harness onNext={jest.fn()} />);
    await fireEvent.press(screen.getByLabelText("전체 동의하기, 필수 및 선택 약관에 일괄 동의합니다"));
    expect(screen.getByLabelText("선택 혜택 및 이벤트 알림 수신 동의").props.accessibilityState).toEqual({ checked: true });
  });
});
