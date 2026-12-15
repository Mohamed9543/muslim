import { computeKhatmaProgress, Khatma, KHATMA_TOTAL_PAGES, useKhatmaStore } from "@/store/khatmaStore";
import { useDhikrStore } from "@/store/dhikrStore";
import { computeStreak, dailyIndex, localDateKey, addDays } from "@/utils/date";
import { normalizeForSearch, ADHKAR_CATEGORIES, DUA_CATEGORIES, HISN_CHAPTERS, categoryItems, dhikrOfTheDay, hadithOfTheDay, getChapter, searchHisn } from "@/services/contentService";
import { gradeLabel, parseFavoriteId, favoriteId, COLLECTIONS } from "@/services/hadithLibrary";

const plan = (over: Partial<Khatma> = {}): Khatma => ({
  id: "k1",
  title: "t",
  targetDays: 30,
  startDate: new Date(2026, 11, 1, 9).toISOString(),
  status: "active",
  readPages: [],
  dailyPages: {},
  pausedDays: 0,
  updatedAt: new Date().toISOString(),
  ...over,
});

describe("Khatma progress", () => {
  it("covers printed pages 2–604", () => {
    expect(KHATMA_TOTAL_PAGES).toBe(603);
  });

  it("computes the daily target for a fresh 30-day plan", () => {
    const p = computeKhatmaProgress(plan(), new Date(2026, 11, 1, 12));
    expect(p.dailyTarget).toBe(21); // ceil(603 / 30)
    expect(p.remaining).toBe(603);
    expect(p.nextPage).toBe(2);
    expect(p.percent).toBe(0);
  });

  it("counts each page once and finds the next unread page", () => {
    const p = computeKhatmaProgress(plan({ readPages: [2, 3, 3, 5] }), new Date(2026, 11, 2, 12));
    expect(p.completed).toBe(3);
    expect(p.nextPage).toBe(4);
  });

  it("moves the target date forward by paused days", () => {
    const a = computeKhatmaProgress(plan(), new Date(2026, 11, 5));
    const b = computeKhatmaProgress(plan({ pausedDays: 3 }), new Date(2026, 11, 5));
    expect(b.targetEndDate.getTime() - a.targetEndDate.getTime()).toBe(3 * 86400_000);
  });

  it("records reading into the active plan and completes it on the last page", () => {
    useKhatmaStore.setState({ khatmas: [], pendingRemoteDeletes: [] });
    const k = useKhatmaStore.getState().createKhatma({ title: "x", targetDays: 7 });
    useKhatmaStore.setState((s) => ({ khatmas: s.khatmas.map((x) => (x.id === k.id ? { ...x, readPages: Array.from({ length: 602 }, (_, i) => i + 2) } : x)) }));
    useKhatmaStore.getState().recordPageRead(604);
    expect(useKhatmaStore.getState().khatmas[0].status).toBe("completed");
  });

  it("keeps only one active plan", () => {
    useKhatmaStore.setState({ khatmas: [], pendingRemoteDeletes: [] });
    useKhatmaStore.getState().createKhatma({ title: "a", targetDays: 30 });
    useKhatmaStore.getState().createKhatma({ title: "b", targetDays: 7 });
    expect(useKhatmaStore.getState().khatmas.filter((k) => k.status === "active")).toHaveLength(1);
  });

  it("merges remote pages without losing local ones, and queues remote deletes", () => {
    useKhatmaStore.setState({ khatmas: [{ ...plan({ readPages: [2, 3] }), remoteId: "r1" }], pendingRemoteDeletes: [] });
    useKhatmaStore.getState().mergeRemote([{ _id: "r1", title: "t", startDate: plan().startDate, status: "active", readPages: [3, 4, 999], updatedAt: new Date(0).toISOString() }]);
    expect([...useKhatmaStore.getState().khatmas[0].readPages].sort((a, b) => a - b)).toEqual([2, 3, 4]);
    useKhatmaStore.getState().deleteKhatma("k1");
    expect(useKhatmaStore.getState().pendingRemoteDeletes).toEqual(["r1"]);
  });
});

describe("dates and streaks", () => {
  it("counts consecutive days ending today or yesterday", () => {
    const today = new Date(2026, 11, 14, 10);
    const days = [0, 1, 2, 4].map((n) => localDateKey(addDays(today, -n)));
    expect(computeStreak(days, today)).toBe(3);
    expect(computeStreak([localDateKey(addDays(today, -1))], today)).toBe(1);
    expect(computeStreak([localDateKey(addDays(today, -3))], today)).toBe(0);
  });

  it("daily picks are deterministic per day", () => {
    const d = new Date(2026, 11, 14, 8);
    expect(dailyIndex(42, d, 2)).toBe(dailyIndex(42, new Date(2026, 11, 14, 22), 2));
    expect(hadithOfTheDay(d).n).toBe(hadithOfTheDay(new Date(2026, 11, 14, 23)).n);
    expect(dhikrOfTheDay(d)?.id).toBeDefined();
  });
});

describe("adhkar counters", () => {
  it("caps a counter at its repeat count and adds to today's total", () => {
    useDhikrStore.setState({ adhkarCounts: {}, adhkarDay: localDateKey(), dailyCounts: {}, lifetimeTotal: 0 });
    const s = useDhikrStore.getState();
    expect(s.countAdhkar("hisn-1", 2)).toBe(1);
    expect(s.countAdhkar("hisn-1", 2)).toBe(2);
    expect(s.countAdhkar("hisn-1", 2)).toBe(2);
    expect(useDhikrStore.getState().todayTotal()).toBe(2);
  });

  it("starts a new day from zero", () => {
    useDhikrStore.setState({ adhkarCounts: { "hisn-1": 3 }, adhkarDay: "2000-01-01" });
    expect(useDhikrStore.getState().getAdhkarCount("hisn-1")).toBe(0);
  });
});

describe("bundled religious content", () => {
  it("contains all 132 Hisn al-Muslim chapters with valid repeat counts", () => {
    expect(HISN_CHAPTERS).toHaveLength(132);
    for (const c of HISN_CHAPTERS) {
      expect(c.items.length).toBeGreaterThan(0);
      for (const i of c.items) {
        expect(i.text.length).toBeGreaterThan(5);
        expect(Number.isInteger(i.repeat) && i.repeat >= 1).toBe(true);
      }
    }
  });

  it("every category points at real chapters", () => {
    for (const cat of [...ADHKAR_CATEGORIES, ...DUA_CATEGORIES]) {
      for (const id of cat.chapters) expect(getChapter(id)).toBeDefined();
      expect(categoryItems(cat).length).toBeGreaterThan(0);
    }
  });

  it("morning/evening adhkar open with Ayat al-Kursi", () => {
    const first = categoryItems(ADHKAR_CATEGORIES[0])[0];
    expect(normalizeForSearch(first.text)).toContain(normalizeForSearch("اللَّهُ لا إِلَهَ إِلا هُوَ الْحَيُّ الْقَيُّومُ"));
  });

  it("search ignores diacritics", () => {
    expect(searchHisn("استغفر الله").length).toBeGreaterThan(0);
  });

  it("hadith grades are translated only when the exact phrase is known", () => {
    expect(gradeLabel({ grader: "Al-Albani", grade: "Hasan Sahih" })).toMatchObject({ grader: "الألباني", grade: "حسن صحيح", tone: "sahih" });
    expect(gradeLabel({ grader: "Someone", grade: "Unusual Grade" }).grade).toBe("Unusual Grade");
    expect(gradeLabel({ grader: "Al-Albani", grade: "Daif" }).tone).toBe("daif");
  });

  it("favorite ids round-trip", () => {
    expect(parseFavoriteId(favoriteId({ collection: "bukhari", number: 8 }))).toEqual({ collection: "bukhari", number: 8 });
    expect(COLLECTIONS.find((c) => c.key === "nawawi")?.total).toBe(42);
  });
});

describe("mosque source validation", () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { assertOverpassResult } = require("@/services/mosqueService");
  it("accepts a real Overpass body, including an honest empty one", () => {
    expect(assertOverpassResult({ elements: [{ id: 1 }] })).toHaveLength(1);
    expect(assertOverpassResult({ elements: [] })).toHaveLength(0);
  });
  it("treats ban / runtime-error / malformed bodies as failures, not as 'no mosques'", () => {
    expect(() => assertOverpassResult({ error: "Your queries are permanently banned" })).toThrow();
    expect(() => assertOverpassResult({ elements: [], remark: "runtime error: Query timed out" })).toThrow();
    expect(() => assertOverpassResult("<html>error</html>")).toThrow();
    expect(() => assertOverpassResult(null)).toThrow();
  });
});
