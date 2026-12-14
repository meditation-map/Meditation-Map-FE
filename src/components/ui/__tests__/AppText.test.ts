import { resolveLineHeight } from "@/components/ui/AppText";

describe("AppText 줄 높이", () => {
  it("글자 크기만 키우면 줄 높이도 비율대로 (제목 잘림 방지)", () => {
    expect(resolveLineHeight("body2", { fontSize: 22, fontWeight: "700" })).toBe(31);
    expect(resolveLineHeight("body2", [{ fontSize: 24 }, { color: "red" }])).toBe(34);
  });
  it("줄 높이를 직접 줬거나 크기를 안 바꿨으면 손대지 않는다", () => {
    expect(resolveLineHeight("body2", { fontSize: 22, lineHeight: 28 })).toBeUndefined();
    expect(resolveLineHeight("body2", { color: "red" })).toBeUndefined();
    expect(resolveLineHeight("body2", { fontSize: 14 })).toBeUndefined();
  });
  it("작은 글자도 위아래 여유를 둔다", () => {
    expect(resolveLineHeight("body2", { fontSize: 11 })).toBe(15);
  });
});
