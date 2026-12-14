import { buildInterestGroups, guessInterestGroup, ownerKeywords } from "@/components/signup/interestGroups";
import type { InterestDto } from "@/services/meditation/repositories/catalogRepository";
import type { MeditationExpert, MeditationPlace } from "@/services/meditation/types";

const dto = (name: string, sortOrder: number, category: string | null = null): InterestDto => ({
  id: name, name, description: null, imageUrl: null, sortOrder, active: true, category,
});

describe("관심사 묶음", () => {
  it("이름으로 묶음을 짐작하고 모르면 기타", () => {
    expect(guessInterestGroup("하타 요가")).toBe("요가 수련");
    expect(guessInterestGroup("싱잉볼 사운드배스")).toBe("명상 & 사운드");
    expect(guessInterestGroup("사찰 템플스테이")).toBe("전통 & 치유");
    expect(guessInterestGroup("커피")).toBe("기타");
  });

  it("관리자 키워드 + 센터 키워드를 합치고, 관리자 분류가 우선, 중복은 한 번만, 기타는 맨 뒤", () => {
    const groups = buildInterestGroups(
      [dto("수면", 2, "명상 & 사운드"), dto("빈야사 요가", 1), dto("독서", 3)],
      ["빈야사요가", "다도 클래스", "#아로마 힐링"]
    );
    expect(groups.map((g) => g.title)).toEqual(["요가 수련", "명상 & 사운드", "전통 & 치유", "기타"]);
    expect(groups[0].items).toEqual(["빈야사 요가"]);
    expect(groups[2].items).toEqual(["다도 클래스", "아로마 힐링"]);
    expect(groups[3].items).toEqual(["독서"]);
  });

  it("이미 고른 값은 목록에 없어도 남긴다", () => {
    expect(buildInterestGroups([], [], ["예전 키워드"])).toEqual([{ title: "기타", icon: "other", items: ["예전 키워드"] }]);
  });

  it("숨김 전문가·장소의 키워드는 빼고, 너무 긴 키워드도 뺀다", () => {
    const experts = [
      { classTypes: ["하타 요가"], hidden: false },
      { classTypes: ["숨김 클래스"], hidden: true },
    ] as unknown as MeditationExpert[];
    const places = [{ themes: ["숲 명상", "가".repeat(21)], hidden: false }] as unknown as MeditationPlace[];
    expect(ownerKeywords(experts, places)).toEqual(["하타 요가", "숲 명상"]);
  });
});
