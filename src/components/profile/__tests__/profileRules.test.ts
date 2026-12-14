import {
  emailLocalPart,
  isEmailFormatValid,
  meetsPasswordPolicy,
  memberSinceYear,
  mergeOptions,
  needsOnboarding,
  passwordPolicyError,
  profileDisplayName,
  profileInitial,
  signUpErrorMessage,
  toggleValue,
} from "../accountRules";
import {
  addRow,
  CREDENTIAL_MAX_ROWS,
  decodeCredentials,
  encodeCredentials,
  initialRows,
  patchRow,
  removeRow,
} from "../credentialRows";
import {
  addCustomClassType,
  formatOpeningDateInput,
  isExpertDraftValid,
  isOpeningDateValid,
  mergeExpertDraft,
  sanitizeBusinessNumber,
} from "../expertDraft";
import { decideSwipe, gradientFor, resistedDrag, toggleLike } from "../interestDeckRules";
import { validateInquiry } from "../inquiryForm";
import { filterNotices, paginateNotices, patchNotice, shouldLoadDetail, type NoticeListRow } from "../noticeList";

const me = { username: "dev@example.com", displayName: null as string | null, regionIds: ["KR-11"], interests: [] as string[] };

describe("needsOnboarding", () => {
  it("이름이나 관심사가 비었으면 온보딩", () => {
    expect(needsOnboarding({ displayName: null, interests: ["호흡"], termsAgreed: true })).toBe(true);
    expect(needsOnboarding({ displayName: "  ", interests: ["호흡"], termsAgreed: true })).toBe(true);
    expect(needsOnboarding({ displayName: "하늘", interests: [], termsAgreed: true })).toBe(true);
  });
  it("약관 동의 기록이 없으면 이름·관심사가 있어도 온보딩", () => {
    expect(needsOnboarding({ displayName: "하늘", interests: ["호흡"], termsAgreed: false })).toBe(true);
  });
  it("모두 있거나 프로필을 아직 못 받았으면 띄우지 않는다", () => {
    expect(needsOnboarding({ displayName: "하늘", interests: ["호흡"], termsAgreed: true })).toBe(false);
    expect(needsOnboarding(null)).toBe(false);
  });
});

describe("계정 규칙", () => {
  it("이메일 형식", () => {
    expect(isEmailFormatValid(" a@b.co ")).toBe(true);
    expect(isEmailFormatValid("a@b")).toBe(false);
  });
  it("비밀번호 정책 (웹과 같은 문구)", () => {
    expect(passwordPolicyError("")).toBeNull();
    expect(passwordPolicyError("abc1")).toBe("8자 이상이어야 합니다");
    expect(passwordPolicyError("12345678")).toBe("영문이 포함되어야 합니다");
    expect(passwordPolicyError("abcdefgh")).toBe("숫자가 포함되어야 합니다");
    expect(meetsPasswordPolicy("abcdefg1")).toBe(true);
    expect(meetsPasswordPolicy("")).toBe(false);
  });
  it("가입 오류 문구", () => {
    expect(signUpErrorMessage("User already registered")).toBe("이미 가입된 이메일입니다.");
    expect(signUpErrorMessage("")).toBe("회원가입에 실패했습니다.");
  });
  it("표시 이름·이니셜·가입 연도", () => {
    expect(profileDisplayName({ displayName: null, username: "dev@example.com" }, null)).toBe("dev");
    expect(profileDisplayName({ displayName: "하늘", username: "x" }, null)).toBe("하늘");
    expect(profileDisplayName(null, null)).toBe("명상가");
    expect(profileInitial("dev")).toBe("D");
    expect(profileInitial(" ")).toBe("명");
    expect(memberSinceYear("2024-03-01T00:00:00Z")).toBe(2024);
    expect(memberSinceYear(null, new Date("2026-11-25"))).toBe(2026);
    expect(emailLocalPart("sun@x.kr")).toBe("sun");
  });
  it("토글·옵션 합치기 (골라 둔 값은 관리자 목록에서 빠져도 남는다)", () => {
    expect(toggleValue(["a"], "a")).toEqual([]);
    expect(toggleValue(["a"], "b")).toEqual(["a", "b"]);
    expect(mergeOptions(["호흡", "걷기"], ["걷기", "차명상"])).toEqual(["호흡", "걷기", "차명상"]);
  });
});

describe("credentialRows (웹 CredentialListField 저장 형식)", () => {
  it("제목 · 내용으로 나누고 합친다", () => {
    expect(decodeCredentials(["명상지도사 1급 · 한국명상학회", "단독"])).toEqual([
      { title: "명상지도사 1급", detail: "한국명상학회" },
      { title: "단독", detail: "" },
    ]);
    expect(
      encodeCredentials([
        { title: " 제목 ", detail: " 내용 " },
        { title: "", detail: "내용만" },
        { title: "제목만", detail: "" },
        { title: " ", detail: "" },
      ])
    ).toEqual(["제목 · 내용", "내용만", "제목만"]);
  });
  it("빈 값이면 빈 줄 하나로 시작, 마지막 줄을 지워도 빈 줄이 남는다", () => {
    expect(initialRows([])).toEqual([{ title: "", detail: "" }]);
    expect(removeRow([{ title: "a", detail: "" }], 0)).toEqual([{ title: "", detail: "" }]);
  });
  it("편집 중 공백을 지우지 않는다", () => {
    const rows = patchRow(initialRows([]), 0, "title", "서울 명상 ");
    expect(rows[0].title).toBe("서울 명상 ");
  });
  it("최대 줄 수를 넘기지 않는다", () => {
    let rows = initialRows([]);
    for (let i = 0; i < 30; i++) rows = addRow(rows);
    expect(rows).toHaveLength(CREDENTIAL_MAX_ROWS);
  });
});

describe("expertDraft", () => {
  it("저장된 값을 빈 초안 위에 덮는다", () => {
    const d = mergeExpertDraft(me, { intro: "소개" });
    expect(d).toMatchObject({ name: "dev", intro: "소개", regionIds: ["KR-11"], hidden: false });
    expect(mergeExpertDraft({ ...me, displayName: "하늘" }, null).name).toBe("하늘");
  });
  it("활동명·소개·지역이 있어야 저장 가능", () => {
    const d = mergeExpertDraft(me, null);
    expect(isExpertDraftValid(d)).toBe(false);
    expect(isExpertDraftValid({ ...d, intro: "x" })).toBe(true);
    expect(isExpertDraftValid({ ...d, intro: "x", regionIds: [] })).toBe(false);
  });
  it("직접 입력 분야", () => {
    expect(addCustomClassType(["a"], " 차명상 ")).toEqual(["a", "차명상"]);
    expect(addCustomClassType(["a"], "a")).toEqual(["a"]);
    expect(addCustomClassType(["a"], " ")).toEqual(["a"]);
  });
  it("사업자번호·개업일자 입력 정리", () => {
    expect(sanitizeBusinessNumber("123-45 abc6789")).toBe("123-456789");
    expect(formatOpeningDateInput("2024")).toBe("2024");
    expect(formatOpeningDateInput("20240")).toBe("2024-0");
    expect(formatOpeningDateInput("2024-03-15x99")).toBe("2024-03-15");
    expect(isOpeningDateValid("")).toBe(true);
    expect(isOpeningDateValid("2024-02-29")).toBe(true);
    expect(isOpeningDateValid("2023-02-29")).toBe(false);
    expect(isOpeningDateValid("2024-3-1")).toBe(false);
  });
});

describe("interestDeckRules", () => {
  it("넘김 판정", () => {
    expect(decideSwipe(10, false, true, true)).toBe("tap");
    expect(decideSwipe(10, true, true, true)).toBe("cancel");
    expect(decideSwipe(-90, true, true, true)).toBe("next");
    expect(decideSwipe(90, true, true, true)).toBe("prev");
    expect(decideSwipe(90, true, false, true)).toBe("cancel");
    expect(decideSwipe(-90, true, true, false)).toBe("cancel");
  });
  it("막힌 방향은 25%만 따라온다", () => {
    expect(resistedDrag(40, false, true)).toBe(10);
    expect(resistedDrag(-40, false, true)).toBe(-40);
  });
  it("하트 — 새로 고르면 다음 장, 취소·마지막 장은 머문다", () => {
    expect(toggleLike([], "호흡", true)).toEqual({ selected: ["호흡"], advance: true });
    expect(toggleLike(["호흡"], "호흡", true)).toEqual({ selected: [], advance: false });
    expect(toggleLike([], "호흡", false)).toEqual({ selected: ["호흡"], advance: false });
  });
  it("배경색은 이름으로 고정", () => {
    expect(gradientFor("호흡")).toEqual(gradientFor("호흡"));
  });
});

describe("문의 검사", () => {
  it("빈 칸이 있으면 웹과 같은 문구", () => {
    expect(validateInquiry({ email: "a@b.c", subject: " ", body: "x" })).toBe("이메일, 제목, 내용을 모두 입력해 주세요.");
    expect(validateInquiry({ email: "a@b.c", subject: "s", body: "x" })).toBeNull();
  });
});

describe("noticeList", () => {
  const row = (id: string, over: Partial<NoticeListRow> = {}): NoticeListRow => ({
    id,
    category: "안내",
    title: `공지 ${id}`,
    date: "2026-11-01",
    summary: "",
    ...over,
  });
  const rows = Array.from({ length: 8 }, (_, i) => row(String(i + 1)));

  it("제목·요약·받아 둔 본문에서 찾는다", () => {
    const withDetail = patchNotice(rows, "3", { details: { paragraphs: ["점검 일정 안내"] } });
    expect(filterNotices(withDetail, "점검").map((n) => n.id)).toEqual(["3"]);
    expect(filterNotices(withDetail, "  ")).toHaveLength(8);
    expect(filterNotices(withDetail, "공지 7").map((n) => n.id)).toEqual(["7"]);
  });
  it("6건씩 나누고 페이지는 1 이상·끝 이하", () => {
    expect(paginateNotices(rows, 1).items).toHaveLength(6);
    expect(paginateNotices(rows, 5)).toMatchObject({ page: 2, totalPages: 2 });
    expect(paginateNotices([], 1)).toMatchObject({ page: 1, totalPages: 1, items: [] });
  });
  it("본문은 한 번만 받는다", () => {
    expect(shouldLoadDetail(row("1"))).toBe(true);
    expect(shouldLoadDetail(row("1", { detailLoading: true }))).toBe(false);
    expect(shouldLoadDetail(row("1", { details: { paragraphs: [] } }))).toBe(false);
  });
});
