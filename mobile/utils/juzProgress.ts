import { getPageInfo, MUSHAF_FIRST_PAGE, MUSHAF_LAST_PAGE } from "@/services/mushafSource";

/** Printed pages of each juz in this edition, computed once from the page index. */
let cache: number[][] | null = null;
export function juzPages(): number[][] {
  if (cache) return cache;
  const out: number[][] = Array.from({ length: 30 }, () => []);
  for (let p = MUSHAF_FIRST_PAGE; p <= MUSHAF_LAST_PAGE; p++) {
    out[getPageInfo(p).juz - 1].push(p);
  }
  cache = out;
  return out;
}

export interface JuzTileState {
  juz: number;
  /** Share of this juz's pages that were read (0..1). */
  fraction: number;
  done: boolean;
  current: boolean;
}

/**
 * Tile state for the 30 juz. A juz is "done" only when every one of its pages is in
 * `readPages` — progress is never inferred from the reading position alone.
 */
export function computeJuzTiles(readPages: Iterable<number>, currentPage: number | null): JuzTileState[] {
  const read = new Set(readPages);
  const currentJuz = currentPage ? getPageInfo(currentPage).juz : null;
  return juzPages().map((pages, i) => {
    const count = pages.reduce((n, p) => n + (read.has(p) ? 1 : 0), 0);
    const fraction = pages.length ? count / pages.length : 0;
    return { juz: i + 1, fraction, done: fraction >= 1, current: currentJuz === i + 1 };
  });
}
