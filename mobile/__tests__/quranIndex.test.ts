import { SURAHS, JUZ, HIZB, PAGE_STARTS } from "@/data/quranIndex";
import { MUSHAF_FIRST_PAGE, MUSHAF_LAST_PAGE, clampMushafPage, getPageInfo, mushafPageForAyah, mushafPageForJuz, mushafPageForSurah, searchSurahs } from "@/services/mushafSource";

describe("Quran index", () => {
  it("has 114 surahs and 6236 ayahs", () => {
    expect(SURAHS).toHaveLength(114);
    expect(SURAHS.reduce((a, s) => a + s.numberOfAyahs, 0)).toBe(6236);
    expect(JUZ).toHaveLength(30);
    expect(HIZB).toHaveLength(60);
    expect(PAGE_STARTS).toHaveLength(604);
  });

  it("start pages never decrease", () => {
    for (let i = 1; i < SURAHS.length; i++) expect(SURAHS[i].startPage).toBeGreaterThanOrEqual(SURAHS[i - 1].startPage);
  });
});

describe("Qaloun Mushaf page mapping (printed pages 2–604)", () => {
  it("has no page 1: Al-Fatiha and the start of Al-Baqara share page 2", () => {
    expect(MUSHAF_FIRST_PAGE).toBe(2);
    expect(MUSHAF_LAST_PAGE).toBe(604);
    expect(mushafPageForSurah(1)).toBe(2);
    expect(mushafPageForSurah(2)).toBe(2);
    expect(clampMushafPage(1)).toBe(2);
    expect(clampMushafPage(9999)).toBe(604);
    const p2 = getPageInfo(2);
    expect(p2.surahs.map((s) => s.number)).toEqual([1, 2]);
  });

  // Checkpoints verified visually against the scanned edition.
  it.each([
    [3, 50],
    [4, 77],
    [18, 293],
    [36, 440],
    [67, 562],
    [114, 604],
  ])("surah %i starts on printed page %i", (surah, page) => {
    expect(mushafPageForSurah(surah)).toBe(page);
  });

  it.each([
    [1, 2],
    [2, 22],
    [30, 582],
  ])("juz %i starts on printed page %i", (juz, page) => {
    expect(mushafPageForJuz(juz)).toBe(page);
  });

  it("maps Ayat al-Kursi (2:255) to page 42", () => {
    expect(mushafPageForAyah(2, 255)).toBe(42);
  });

  // Hizb boundaries come from the standard (Madani) index: hizb 6 opens at Al Imran 15.
  it("page 50 reports juz 3, hizb 5 and page 51 hizb 6", () => {
    const info = getPageInfo(50);
    expect(info.juz).toBe(3);
    expect(info.hizb).toBe(5);
    expect(getPageInfo(51).hizb).toBe(6);
  });

  it("finds surahs by Arabic name without diacritics and by number", () => {
    expect(searchSurahs("الكهف")[0]?.number).toBe(18);
    expect(searchSurahs("18")[0]?.number).toBe(18);
  });
});
