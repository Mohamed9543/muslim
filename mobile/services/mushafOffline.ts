import { Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getMushafPageUrl, MUSHAF_FIRST_PAGE, MUSHAF_LAST_PAGE } from "./mushafSource";

/**
 * Permanent offline copies of Mushaf pages (native only).
 *
 * expo-image's own disk cache is not enough for an offline-first Quran: the
 * OS evicts it (SDWebImage ages files out after a week by default, Glide
 * caps its size). Pages the user views are therefore also copied into the
 * app's document directory, and "download the whole Mushaf" fills the rest.
 * On web the browser HTTP cache is used (the backend serves pages with an
 * immutable one-year Cache-Control header).
 */

export const OFFLINE_SUPPORTED = Platform.OS !== "web" && !!FileSystem.documentDirectory;
const DIR = `${FileSystem.documentDirectory ?? ""}mushaf-qaloon/`;

export function localPageUri(page: number): string {
  return `${DIR}page-${page}.jpg`;
}

interface OfflineState {
  downloaded: number[];
  markDownloaded: (page: number) => void;
  clear: () => void;
}

export const useMushafOfflineStore = create<OfflineState>()(
  persist(
    (set, get) => ({
      downloaded: [],
      markDownloaded: (page) => {
        if (get().downloaded.includes(page)) return;
        set((s) => ({ downloaded: [...s.downloaded, page] }));
      },
      clear: () => set({ downloaded: [] }),
    }),
    { name: "noor-mushaf-offline", storage: createJSONStorage(() => AsyncStorage) }
  )
);

let dirReady: Promise<void> | null = null;
function ensureDir(): Promise<void> {
  if (!dirReady) {
    dirReady = FileSystem.makeDirectoryAsync(DIR, { intermediates: true }).catch(() => {});
  }
  return dirReady;
}

const inFlight = new Map<number, Promise<boolean>>();

/** Downloads one page into permanent storage. Resolves true on success. */
export function downloadPage(page: number): Promise<boolean> {
  if (!OFFLINE_SUPPORTED) return Promise.resolve(false);
  if (useMushafOfflineStore.getState().downloaded.includes(page)) return Promise.resolve(true);
  const existing = inFlight.get(page);
  if (existing) return existing;
  const task = (async () => {
    try {
      await ensureDir();
      const target = localPageUri(page);
      const tmp = `${target}.part`;
      const result = await FileSystem.downloadAsync(getMushafPageUrl(page), tmp);
      const type = result.headers?.["Content-Type"] ?? result.headers?.["content-type"] ?? "";
      if (result.status !== 200 || (type && !String(type).startsWith("image/"))) {
        await FileSystem.deleteAsync(tmp, { idempotent: true });
        return false;
      }
      await FileSystem.moveAsync({ from: tmp, to: target });
      useMushafOfflineStore.getState().markDownloaded(page);
      return true;
    } catch {
      return false;
    } finally {
      inFlight.delete(page);
    }
  })();
  inFlight.set(page, task);
  return task;
}

/** Image source for a page: the offline copy when present, else the remote URL. */
export function pageSource(page: number, downloaded: number[]): { uri: string } {
  if (OFFLINE_SUPPORTED && downloaded.includes(page)) return { uri: localPageUri(page) };
  return { uri: getMushafPageUrl(page) };
}

export interface BulkDownloadHandle {
  cancel: () => void;
  done: Promise<{ ok: number; failed: number; cancelled: boolean }>;
}

/** Downloads every page not yet stored, 4 at a time, reporting progress. */
export function downloadAllPages(onProgress: (done: number, total: number) => void): BulkDownloadHandle {
  let cancelled = false;
  const done = (async () => {
    const have = new Set(useMushafOfflineStore.getState().downloaded);
    const queue: number[] = [];
    for (let p = MUSHAF_FIRST_PAGE; p <= MUSHAF_LAST_PAGE; p++) if (!have.has(p)) queue.push(p);
    const total = MUSHAF_LAST_PAGE - MUSHAF_FIRST_PAGE + 1;
    let completed = total - queue.length;
    let ok = 0;
    let failed = 0;
    onProgress(completed, total);
    const worker = async () => {
      while (!cancelled && queue.length) {
        const page = queue.shift()!;
        const success = await downloadPage(page);
        if (success) ok++;
        else failed++;
        completed++;
        onProgress(completed, total);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    return { ok, failed, cancelled };
  })();
  return { cancel: () => (cancelled = true), done };
}

export async function deleteAllPages(): Promise<void> {
  if (!OFFLINE_SUPPORTED) return;
  await FileSystem.deleteAsync(DIR, { idempotent: true }).catch(() => {});
  dirReady = null;
  useMushafOfflineStore.getState().clear();
}
