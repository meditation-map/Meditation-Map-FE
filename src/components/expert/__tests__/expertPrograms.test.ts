import { findProgramForClassLabel, reviewPage, splitPrograms } from "../expertPrograms";
import type { ExpertProgram } from "@/services/meditation/types";

const program = (over: Partial<ExpertProgram>): ExpertProgram => ({
  id: "p",
  title: "",
  status: "ongoing",
  description: "",
  ...over,
});

describe("findProgramForClassLabel (웹과 같은 매칭)", () => {
  const breath = program({ id: "breath", title: "아침 호흡 명상", description: "호흡에 집중", status: "past" });
  const walk = program({ id: "walk", title: "숲길 걷기", description: "걷기 명상", linksClassTypes: ["걷기 명상"] });
  const yoga = program({ id: "yoga", title: "요가 니드라", description: "깊은 휴식", status: "ongoing" });
  const expert = { programs: [breath, walk, yoga] };

  it("linksClassTypes 에 명시된 프로그램을 먼저 고른다", () => {
    expect(findProgramForClassLabel(expert, "걷기 명상")?.id).toBe("walk");
  });

  it("제목·설명에 label 낱말이 있으면 그 프로그램", () => {
    expect(findProgramForClassLabel(expert, "호흡")?.id).toBe("breath");
  });

  it("괄호·가운뎃점을 걷어낸 2자 이상 낱말로도 찾는다", () => {
    expect(findProgramForClassLabel(expert, "니드라(입문)·기초")?.id).toBe("yoga");
  });

  it("못 찾으면 진행 중인 첫 프로그램", () => {
    expect(findProgramForClassLabel(expert, "싱잉볼")?.id).toBe("walk");
  });

  it("진행 중이 없으면 첫 프로그램, 프로그램이 없거나 빈 label 이면 undefined", () => {
    expect(findProgramForClassLabel({ programs: [breath] }, "싱잉볼")?.id).toBe("breath");
    expect(findProgramForClassLabel({ programs: [] }, "싱잉볼")).toBeUndefined();
    expect(findProgramForClassLabel(expert, "  ")).toBeUndefined();
  });
});

describe("splitPrograms", () => {
  it("진행 중과 종료를 나눈다", () => {
    const r = splitPrograms([program({ id: "a" }), program({ id: "b", status: "past" })]);
    expect(r.ongoing.map((p) => p.id)).toEqual(["a"]);
    expect(r.past.map((p) => p.id)).toEqual(["b"]);
  });
});

describe("reviewPage (후기 시트)", () => {
  const reviews = Array.from({ length: 12 }, (_, i) => i);

  it("5건씩 자르고 범위를 벗어난 페이지는 끝으로 맞춘다", () => {
    expect(reviewPage(reviews, 1).items).toEqual([0, 1, 2, 3, 4]);
    expect(reviewPage(reviews, 9)).toMatchObject({ page: 3, totalPages: 3, items: [10, 11] });
    expect(reviewPage(reviews, 1).subtitle).toBe("총 12건 · 5건씩 보기");
  });

  it("한 페이지·빈 목록 문구", () => {
    expect(reviewPage([1, 2], 1).subtitle).toBe("총 2건");
    expect(reviewPage([], 1)).toMatchObject({ totalPages: 0, page: 1, subtitle: "등록된 후기가 없어요." });
  });
});
