import { WELCOME_SLIDES, coverFrame, nextSlideIndex, slideIndexFromOffset } from "../welcomeSlides";

describe("첫 화면 슬라이드", () => {
  it("슬라이드는 3장이고 문구가 서로 다르다", () => {
    expect(WELCOME_SLIDES).toHaveLength(3);
    expect(new Set(WELCOME_SLIDES.map((s) => s.highlight)).size).toBe(3);
  });

  it("마지막 다음은 처음으로 돈다", () => {
    expect(nextSlideIndex(0, 3)).toBe(1);
    expect(nextSlideIndex(2, 3)).toBe(0);
    expect(nextSlideIndex(0, 0)).toBe(0);
  });

  it("스크롤 위치를 슬라이드 번호로 바꾸고 범위를 넘지 않는다", () => {
    expect(slideIndexFromOffset(0, 360, 3)).toBe(0);
    expect(slideIndexFromOffset(370, 360, 3)).toBe(1);
    expect(slideIndexFromOffset(9999, 360, 3)).toBe(2);
    expect(slideIndexFromOffset(-50, 360, 3)).toBe(0);
    expect(slideIndexFromOffset(100, 0, 3)).toBe(0);
  });

  it("사진이 화면을 빈틈없이 덮는다 (세로 화면·확대 포함)", () => {
    for (const zoom of [1, 1.35]) {
      for (const focusX of [0, 0.45, 1]) {
        const f = coverFrame(400, 860, 1200 / 896, focusX, zoom);
        expect(f.left).toBeLessThanOrEqual(0);
        expect(f.top).toBeLessThanOrEqual(0);
        expect(f.left + f.width).toBeGreaterThanOrEqual(400 - 1e-6);
        expect(f.top + f.height).toBeGreaterThanOrEqual(860 - 1e-6);
      }
    }
  });
});
