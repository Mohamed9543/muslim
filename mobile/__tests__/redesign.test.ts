import { countLabel, DAYS, TIMES } from "@/utils/arabicPlural";
import { computeJuzTiles, juzPages } from "@/utils/juzProgress";

describe("countLabel (Arabic counted nouns)", () => {
  it("uses the dual and singular forms", () => {
    expect(countLabel(1, DAYS)).toBe("يوم واحد");
    expect(countLabel(2, DAYS)).toBe("يومان");
  });
  it("uses the plural for 3–10 and the accusative singular from 11", () => {
    expect(countLabel(7, DAYS)).toBe("7 أيام");
    expect(countLabel(10, DAYS)).toBe("10 أيام");
    expect(countLabel(15, DAYS)).toBe("15 يومًا");
    expect(countLabel(30, DAYS)).toBe("30 يومًا");
    expect(countLabel(103, DAYS)).toBe("103 أيام");
  });
  it("counts dhikr repetitions", () => {
    expect(countLabel(1, TIMES)).toBe("مرة واحدة");
    expect(countLabel(2, TIMES)).toBe("مرتين");
    expect(countLabel(3, TIMES)).toBe("3 مرات");
    expect(countLabel(33, TIMES)).toBe("33 مرة");
    expect(countLabel(100, TIMES)).toBe("100 مرة");
  });
});

describe("juz tiles", () => {
  it("covers every printed page 2–604 exactly once across 30 juz", () => {
    const all = juzPages().flat();
    expect(juzPages()).toHaveLength(30);
    expect(all).toHaveLength(603);
    expect(new Set(all).size).toBe(603);
    expect(Math.min(...all)).toBe(2);
    expect(Math.max(...all)).toBe(604);
  });

  it("glazes a juz only when all of its pages are read", () => {
    const juz1 = juzPages()[0];
    const almost = computeJuzTiles(juz1.slice(0, -1), null);
    expect(almost[0].done).toBe(false);
    expect(almost[0].fraction).toBeGreaterThan(0.9);
    const full = computeJuzTiles(juz1, null);
    expect(full[0].done).toBe(true);
    expect(full.filter((t) => t.done)).toHaveLength(1);
  });

  it("never infers progress from the reading position alone", () => {
    const tiles = computeJuzTiles([], 300);
    expect(tiles.every((t) => t.fraction === 0)).toBe(true);
    expect(tiles.filter((t) => t.current)).toHaveLength(1);
  });
});
