import { EMPTY_AGREEMENT, hasConsentRecord, requiredTermsAgreed, toConsentRecord, toggleAllTerms } from "@/components/profile/terms";
import { defaultNickname, nicknameError, recommendPlaces, seededRandom, suggestNicknames, toggleRegion } from "@/components/signup/signupRules";
import type { MeditationPlace } from "@/services/meditation/types";

describe("닉네임 규칙", () => {
  it("한글·영문·숫자 2~12자만 통과", () => {
    expect(nicknameError("마음여행자")).toBeNull();
    expect(nicknameError("zen99")).toBeNull();
    expect(nicknameError("")).not.toBeNull();
    expect(nicknameError("가")).not.toBeNull();
    expect(nicknameError("가나다라마바사아자차카타파")).not.toBeNull();
    expect(nicknameError("마음 여행")).not.toBeNull();
    expect(nicknameError("zen_99")).not.toBeNull();
  });
  it("기본 닉네임은 쓸 수 없는 글자를 빼고 12자로 자른다", () => {
    expect(defaultNickname("dev.user_01")).toBe("devuser01");
    expect(defaultNickname("a.")).toBe("");
    expect(defaultNickname("abcdefghijklmnop")).toBe("abcdefghijkl");
    expect(defaultNickname(null)).toBe("");
  });
});

describe("지역 고르기", () => {
  it("최대 3곳, 다시 누르면 해제", () => {
    expect(toggleRegion([], "KR-11")).toEqual({ selected: ["KR-11"], full: false });
    expect(toggleRegion(["KR-11"], "KR-11")).toEqual({ selected: [], full: false });
    expect(toggleRegion(["a", "b", "c"], "d")).toEqual({ selected: ["a", "b", "c"], full: true });
  });
});

describe("약관 동의", () => {
  it("필수 4개가 모두 있어야 통과, 전체 동의는 토글", () => {
    expect(requiredTermsAgreed(EMPTY_AGREEMENT)).toBe(false);
    const all = toggleAllTerms(EMPTY_AGREEMENT);
    expect(requiredTermsAgreed(all)).toBe(true);
    expect(toggleAllTerms(all)).toEqual(EMPTY_AGREEMENT);
    expect(requiredTermsAgreed({ ...all, marketing: false })).toBe(true);
    expect(requiredTermsAgreed({ ...all, age14: false })).toBe(false);
  });
  it("동의 기록 만들기·읽기", () => {
    expect(() => toConsentRecord(EMPTY_AGREEMENT)).toThrow();
    const rec = toConsentRecord({ ...toggleAllTerms(EMPTY_AGREEMENT), marketing: false }, new Date("2026-12-01T00:00:00Z"));
    expect(rec).toEqual({ service: true, privacy: true, location: true, age14: true, marketing: false, agreedAt: "2026-12-01T00:00:00.000Z" });
    expect(hasConsentRecord({ consents: rec })).toBe(true);
    expect(hasConsentRecord({})).toBe(false);
    expect(hasConsentRecord(null)).toBe(false);
  });
});

const place = (over: Partial<MeditationPlace>): MeditationPlace =>
  ({ id: "p", regionId: "KR-11", name: "장소", shortDescription: "", description: "", address: "", thumbnailUrl: "", hashtags: [], themes: [], hasTempleStay: false, duration: "", organization: {}, externalLink: "", detailSections: [], ...over }) as MeditationPlace;

describe("가입 완료 추천", () => {
  const places = [
    place({ id: "a", regionId: "KR-11", themes: ["요가"], rating: 4.1 }),
    place({ id: "b", regionId: "KR-11", themes: ["명상"], rating: 4.9 }),
    place({ id: "c", regionId: "KR-26", themes: ["요가"], rating: 5 }),
    place({ id: "d", regionId: "KR-11", themes: ["요가"], hidden: true }),
  ];
  it("고른 지역 안에서 관심사가 맞는 곳 먼저, 숨김 제외", () => {
    expect(recommendPlaces(places, ["KR-11"], ["요가"]).map((p) => p.id)).toEqual(["a", "b"]);
  });
  it("지역에 장소가 없으면 전체에서 고른다", () => {
    expect(recommendPlaces(places, ["KR-49"], []).map((p) => p.id)).toEqual(["c", "b", "a"]);
  });
});


describe("추천 닉네임 (DB 수식어 + 받아온 이름)", () => {
  const prefixes = ["고요한", "새벽빛", "숨쉬는", "물결"];
  it("수식어를 성을 뺀 이름 앞에 붙인다", () => {
    const list = suggestNicknames("김민수", prefixes, seededRandom(1));
    expect(list).toHaveLength(3);
    for (const n of list) {
      expect(n.endsWith("민수")).toBe(true);
      expect(prefixes.some((p) => n.startsWith(p))).toBe(true);
      expect(nicknameError(n)).toBeNull();
    }
  });
  it("시드가 바뀌면(다른 추천) 조합이 바뀐다", () => {
    const seen = new Set<string>();
    for (let s = 0; s < 8; s++) seen.add(suggestNicknames("김민수", prefixes, seededRandom(s)).join(","));
    expect(seen.size).toBeGreaterThan(1);
  });
  it("수식어가 모자라면 이름+숫자로 채우고, 12자를 넘는 조합은 뺀다", () => {
    const list = suggestNicknames("김민수", ["고요한"], seededRandom(3));
    expect(list[0]).toBe("고요한민수");
    expect(list.slice(1).every((n) => /^김민수\d{4}$/.test(n))).toBe(true);
    for (const n of suggestNicknames("abcdefghijkl", ["새벽빛"], seededRandom(2))) expect(n.length).toBeLessThanOrEqual(12);
  });
  it("이름이 없으면 기본 이름으로", () => {
    expect(suggestNicknames("", ["고요한"], seededRandom(1))[0]).toBe("고요한여행자");
  });
});
