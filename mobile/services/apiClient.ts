import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL } from "@/config/env";

const ACCESS_TOKEN_KEY = "noor_access_token";
const REFRESH_TOKEN_KEY = "noor_refresh_token";

/**
 * `expo-secure-store` has no web implementation (it's iOS/Android-only by
 * design — there's no OS keychain to back it in a browser) and throws
 * "getValueWithKeyAsync is not a function" if called there. Fall back to
 * AsyncStorage (which itself shims to `localStorage` on web) on that
 * platform; it's less hardened than the OS keychain, which is an inherent
 * limitation of storing tokens in a browser at all, not something this app
 * can work around.
 */
const secureStorage = Platform.OS === "web"
  ? {
      getItemAsync: (key: string) => AsyncStorage.getItem(key),
      setItemAsync: (key: string, value: string) => AsyncStorage.setItem(key, value),
      deleteItemAsync: (key: string) => AsyncStorage.removeItem(key),
    }
  : SecureStore;

export const tokenStorage = {
  async getAccessToken(): Promise<string | null> {
    return secureStorage.getItemAsync(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken(): Promise<string | null> {
    return secureStorage.getItemAsync(REFRESH_TOKEN_KEY);
  },
  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await secureStorage.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await secureStorage.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  },
  async clear(): Promise<void> {
    await secureStorage.deleteItemAsync(ACCESS_TOKEN_KEY);
    await secureStorage.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
};

export interface ApiErrorShape {
  status: number | null;
  message: string;
  data?: unknown;
}

export function normalizeApiError(error: unknown): ApiErrorShape {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string }>;
    // No `response` means the request never reached the server (offline,
    // wrong host/port, CORS, DNS failure, timeout) — axios's own `.message`
    // for this case is a raw, untranslated English string like "Network
    // Error", which must never reach this Arabic-only UI directly.
    if (!axiosError.response) {
      return {
        status: null,
        message: "تعذر الاتصال بالخادم. تأكد من اتصالك بالإنترنت وأن الخادم يعمل.",
        data: undefined,
      };
    }
    // Normally axios auto-parses a JSON response into an object, but if the
    // server ever responds with a JSON *string* body (wrong Content-Type,
    // a proxy in between, etc.) `response.data` stays a raw string and
    // `.message` on a string is `undefined` — try to recover the real
    // message before giving up.
    let body = axiosError.response.data;
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        // not JSON either; fall through to the generic message below
      }
    }
    return {
      status: axiosError.response.status,
      message: (body as { message?: string })?.message ?? `حدث خطأ غير متوقع (${axiosError.response.status}). حاول مرة أخرى.`,
      data: body,
    };
  }
  return { status: null, message: "حدث خطأ غير متوقع. حاول مرة أخرى." };
}

let isRefreshing = false;
let pendingQueue: Array<(token: string | null) => void> = [];

function resolvePendingQueue(token: string | null) {
  pendingQueue.forEach((cb) => cb(token));
  pendingQueue = [];
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await tokenStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    const refreshToken = await tokenStorage.getRefreshToken();
    if (!refreshToken) {
      await tokenStorage.clear();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push((newToken) => {
          if (!newToken) {
            reject(error);
            return;
          }
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
          }
          resolve(apiClient(originalRequest));
        });
      });
    }

    isRefreshing = true;
    try {
      const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
      const newAccessToken: string = data?.data?.accessToken ?? data?.accessToken;
      const newRefreshToken: string = data?.data?.refreshToken ?? data?.refreshToken ?? refreshToken;

      await tokenStorage.setTokens(newAccessToken, newRefreshToken);
      resolvePendingQueue(newAccessToken);

      if (originalRequest.headers) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
      }
      return apiClient(originalRequest);
    } catch (refreshError) {
      resolvePendingQueue(null);
      await tokenStorage.clear();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;
