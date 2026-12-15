/**
 * Backwards-compatible shim. The Qaloun Mushaf source now lives in
 * services/mushafSource.ts (verified page range 2..604, configurable image
 * source, surah/juz/hizb index).
 */
import { getMushafPageUrl, MUSHAF_FIRST_PAGE, MUSHAF_LAST_PAGE } from "./mushafSource";

export const QALOON_FIRST_PAGE = MUSHAF_FIRST_PAGE;
export const QALOON_LAST_PAGE = MUSHAF_LAST_PAGE;
export const getQaloonPageImageUrl = getMushafPageUrl;

export const qaloonMushafService = { QALOON_FIRST_PAGE, QALOON_LAST_PAGE, getQaloonPageImageUrl };
export default qaloonMushafService;
