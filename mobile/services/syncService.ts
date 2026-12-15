import NetInfo from "@react-native-community/netinfo";
import { apiClient } from "@/services/apiClient";
import { useAuthStore } from "@/store/authStore";
import { localDayCounts, readingStreak, useReadingStore } from "@/store/readingStore";
import { useDhikrStore } from "@/store/dhikrStore";
import { useKhatmaStore, RemoteKhatma } from "@/store/khatmaStore";
import { getPageInfo } from "@/services/mushafSource";
import { PAGE_STARTS } from "@/data/quranIndex";
import { localDateKey } from "@/utils/date";

/**
 * Offline-first sync.
 *
 * Everything is written locally first (zustand + AsyncStorage) so guests and
 * offline users never lose anything. For a signed-in account (not the
 * offline demo user) this service pushes local progress to the backend when
 * connectivity is available and merges the server's view back in.
 *
 * Conflict rule: per-day counters are merged with max() on both sides (the
 * server's daily-goal upsert uses $max), so two devices can never overwrite
 * each other's reading downward. Last-read position is last-writer-wins by
 * timestamp.
 */

const DAYS_TO_SYNC = 14;
let timer: ReturnType<typeof setTimeout> | null = null;
let syncing = false;
let online = true;

function canSync(): boolean {
  const { isAuthenticated, user } = useAuthStore.getState();
  return online && isAuthenticated && !!user && user.id !== "demo-user";
}

async function pushReadingPosition(): Promise<void> {
  const { lastPage } = useReadingStore.getState();
  if (!lastPage) return;
  const info = getPageInfo(lastPage);
  const [surah, ayah] = PAGE_STARTS[lastPage - 1] ?? [1, 1];
  await apiClient.put("/reading-progress", { surah, ayah, page: lastPage, juz: info.juz });
}

async function pullReadingPosition(): Promise<void> {
  const res = await apiClient.get("/reading-progress");
  const remote = res.data?.data as { page?: number; updatedAt?: string } | null;
  if (!remote?.page || !remote.updatedAt) return;
  const local = useReadingStore.getState();
  if (!local.lastPageAt || new Date(remote.updatedAt) > new Date(local.lastPageAt)) {
    useReadingStore.setState({ lastPage: remote.page, lastPageAt: remote.updatedAt });
  }
}

async function syncDailyHistory(): Promise<void> {
  const reading = useReadingStore.getState();
  const local = localDayCounts(reading);
  const today = new Date();
  const days: string[] = [];
  for (let i = 0; i < DAYS_TO_SYNC; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(localDateKey(d));
  }
  const dhikrToday = useDhikrStore.getState().todayTotal?.() ?? 0;
  for (const day of days) {
    const pages = local[day] ?? 0;
    const isToday = day === localDateKey(today);
    if (pages === 0 && !(isToday && dhikrToday > 0)) continue;
    await apiClient.put("/daily-goals", {
      date: day,
      quranPagesRead: pages,
      ...(isToday ? { dhikrCompleted: dhikrToday } : {}),
    });
  }
  const res = await apiClient.get("/daily-goals/history", { params: { limit: 60 } });
  const remote: Record<string, number> = {};
  for (const g of (res.data?.data ?? []) as Array<{ date: string; quranPagesRead: number }>) {
    if (g?.date && typeof g.quranPagesRead === "number") remote[g.date] = g.quranPagesRead;
  }
  useReadingStore.getState().mergeHistory(remote);
}

async function pushStatistics(): Promise<void> {
  const reading = useReadingStore.getState();
  await apiClient.put("/statistics", {
    totalPagesRead: reading.totalPagesRead,
    currentStreakDays: readingStreak(reading),
    totalDhikrCount: useDhikrStore.getState().lifetimeTotal ?? 0,
    totalKhatmasCompleted: useKhatmaStore.getState().khatmas.filter((k) => k.status === "completed").length,
  });
}

/** Pushes local plans (create / update with merged pages), applies local deletes, then pulls. */
async function syncKhatmas(): Promise<void> {
  const store = useKhatmaStore.getState();
  for (const remoteId of store.pendingRemoteDeletes) {
    try {
      await apiClient.delete(`/khatmas/${remoteId}`);
      useKhatmaStore.getState().clearPendingDelete(remoteId);
    } catch (e: any) {
      if (e?.response?.status === 404) useKhatmaStore.getState().clearPendingDelete(remoteId);
    }
  }
  for (const k of useKhatmaStore.getState().khatmas) {
    const payload = { title: k.title.slice(0, 80), targetDays: k.targetDays, status: k.status, readPages: k.readPages, pausedDays: k.pausedDays };
    if (!k.remoteId) {
      const res = await apiClient.post("/khatmas", { ...payload, startDate: k.startDate });
      const id = res.data?.data?._id;
      if (id) useKhatmaStore.getState().setRemoteId(k.id, id);
    } else {
      try {
        await apiClient.put(`/khatmas/${k.remoteId}`, payload);
      } catch (e: any) {
        // Deleted on another device: forget the stale link so it is re-created rather than failing forever.
        if (e?.response?.status === 404) useKhatmaStore.setState((s) => ({ khatmas: s.khatmas.map((x) => (x.id === k.id ? { ...x, remoteId: undefined } : x)) }));
      }
    }
  }
  const res = await apiClient.get("/khatmas");
  useKhatmaStore.getState().mergeRemote((res.data?.data ?? []) as RemoteKhatma[]);
}

/** Runs one full sync pass. Safe to call often; concurrent calls are coalesced. */
export async function syncNow(): Promise<boolean> {
  if (syncing || !canSync()) return false;
  syncing = true;
  try {
    await pullReadingPosition().catch(() => {});
    await pushReadingPosition();
    await syncDailyHistory();
    await syncKhatmas().catch(() => {});
    await pushStatistics().catch(() => {});
    return true;
  } catch {
    return false;
  } finally {
    syncing = false;
  }
}

/** Debounced push after reading activity (page turns fire this a lot). */
export function scheduleReadingSync(delayMs = 8000): void {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    syncNow();
  }, delayMs);
}

/** Starts connectivity + auth listeners; returns an unsubscribe function. */
export function startSyncListeners(): () => void {
  const unsubNet = NetInfo.addEventListener((state) => {
    const nowOnline = !!state.isConnected && state.isInternetReachable !== false;
    const cameBack = nowOnline && !online;
    online = nowOnline;
    if (cameBack) scheduleReadingSync(1500);
  });
  const unsubAuth = useAuthStore.subscribe((state, prev) => {
    if (state.isAuthenticated && !prev.isAuthenticated) scheduleReadingSync(1000);
  });
  scheduleReadingSync(3000);
  return () => {
    unsubNet();
    unsubAuth();
    if (timer) clearTimeout(timer);
  };
}

export default { syncNow, scheduleReadingSync, startSyncListeners };
