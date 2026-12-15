import Constants from "expo-constants";

/**
 * Central configuration.
 *
 * Resolution order for each value:
 *   1. EXPO_PUBLIC_* environment variables (inlined by Expo at bundle time —
 *      put them in mobile/.env, see .env.example),
 *   2. app.json `expo.extra`,
 *   3. the defaults below.
 */

type Extra = {
  apiBaseUrl?: string;
  demoMode?: boolean;
  mushafPageUrlTemplate?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Extra;

function envString(value: string | undefined): string | undefined {
  return value && value.trim().length > 0 ? value.trim() : undefined;
}

export const API_BASE_URL: string =
  envString(process.env.EXPO_PUBLIC_API_BASE_URL) ?? extra.apiBaseUrl ?? "http://localhost:4000/api/v1";

export const DEMO_MODE: boolean =
  process.env.EXPO_PUBLIC_DEMO_MODE !== undefined ? process.env.EXPO_PUBLIC_DEMO_MODE === "true" : extra.demoMode ?? true;

/**
 * Where Qaloun Mushaf page images come from. `{page}` is replaced with the
 * printed page number (2..604). Defaults to the Noor backend, which renders
 * pages from the verified local PDF. For production, pre-render the pages
 * (`npm run render:qaloon` in backend/) and host them on a CDN, then point
 * this at e.g. "https://cdn.example.com/qaloon/page-{page}.jpg".
 */
export const MUSHAF_PAGE_URL_TEMPLATE: string =
  envString(process.env.EXPO_PUBLIC_MUSHAF_PAGE_URL_TEMPLATE) ??
  extra.mushafPageUrlTemplate ??
  `${API_BASE_URL}/quran/qaloon-page/{page}`;

export const DEMO_CREDENTIALS = {
  email: "demo@noor.app",
  password: "Demo123456!",
};

export const APP_VERSION: string = Constants.expoConfig?.version ?? "1.0.0";

export const env = {
  API_BASE_URL,
  DEMO_MODE,
  DEMO_CREDENTIALS,
  MUSHAF_PAGE_URL_TEMPLATE,
  APP_VERSION,
};

export default env;
