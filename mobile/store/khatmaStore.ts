import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { addDays, daysBetween, localDateKey } from "@/utils/date";

/** Printed pages of the Qaloun edition: 2..604 → 603 pages to complete a khatma. */
export const KHATMA_FIRST_PAGE = 2;
export const KHATMA_LAST_PAGE = 604;
export const KHATMA_TOTAL_PAGES = KHATMA_LAST_PAGE - KHATMA_FIRST_PAGE + 1;

export type KhatmaStatus = "active" | "paused" | "completed";

export interface Khatma {
  id: string;
  title: string;
  targetDays: number;
  startDate: string; // ISO
  status: KhatmaStatus;
  /** Distinct printed pages read since this khatma started. */
  readPages: number[];
  /** Pages read per local day (for the plan's daily view + server sync). */
  dailyPages: Record<string, number>;
  /** Total days spent paused, so the target date shifts fairly on resume. */
  pausedDays: number;
  pausedAt?: string;
  completedAt?: string;
  remoteId?: string;
  updatedAt: string;
}

export interface KhatmaProgress {
  completed: number;
  remaining: number;
  percent: number;
  /** Pages per day still needed to finish on time (from today). */
  dailyTarget: number;
  /** Pages read today. */
  todayPages: number;
  targetEndDate: Date;
  daysLeft: number;
  /** Next unread page, to resume reading the plan. */
  nextPage: number;
  onTrack: boolean;
}

/** Pure khatma maths — unit-tested in tests/khatma.test.ts. */
export function computeKhatmaProgress(k: Khatma, now: Date = new Date()): KhatmaProgress {
  const completed = new Set(k.readPages.filter((p) => p >= KHATMA_FIRST_PAGE && p <= KHATMA_LAST_PAGE)).size;
  const remaining = Math.max(0, KHATMA_TOTAL_PAGES - completed);
  const start = new Date(k.startDate);
  const targetEndDate = addDays(start, k.targetDays - 1 + k.pausedDays);
  const daysLeft = Math.max(1, daysBetween(now, targetEndDate) + 1);
  const todayPages = k.dailyPages[localDateKey(now)] ?? 0;
  // Today's quota counts pages already read today, so the target doesn't drop as you read.
  const dailyTarget = remaining === 0 ? 0 : Math.ceil((remaining + todayPages) / daysLeft);
  const elapsed = Math.max(1, daysBetween(start, now) + 1 - k.pausedDays);
  const expectedByNow = Math.min(KHATMA_TOTAL_PAGES, Math.round((KHATMA_TOTAL_PAGES / k.targetDays) * elapsed));
  let nextPage = KHATMA_FIRST_PAGE;
  const readSet = new Set(k.readPages);
  while (nextPage <= KHATMA_LAST_PAGE && readSet.has(nextPage)) nextPage++;
  return {
    completed,
    remaining,
    percent: completed / KHATMA_TOTAL_PAGES,
    dailyTarget,
    todayPages,
    targetEndDate,
    daysLeft,
    nextPage: Math.min(nextPage, KHATMA_LAST_PAGE),
    onTrack: completed >= expectedByNow - Math.ceil(KHATMA_TOTAL_PAGES / k.targetDays),
  };
}

interface KhatmaState {
  khatmas: Khatma[];
  /** Server ids of plans deleted on this device, removed from the account on the next sync. */
  pendingRemoteDeletes: string[];
  createKhatma: (input: { title: string; targetDays: number }) => Khatma;
  pauseKhatma: (id: string) => void;
  resumeKhatma: (id: string) => void;
  completeKhatma: (id: string) => void;
  deleteKhatma: (id: string) => void;
  recordPageRead: (page: number) => void;
  setRemoteId: (id: string, remoteId: string) => void;
  /** Merges plans from the server: unions read pages, adds plans created on other devices. */
  mergeRemote: (remote: RemoteKhatma[]) => void;
  clearPendingDelete: (remoteId: string) => void;
  activeKhatma: () => Khatma | undefined;
}

export interface RemoteKhatma {
  _id: string;
  title: string;
  targetDays?: number;
  startDate: string;
  status: string;
  readPages?: number[];
  pausedDays?: number;
  completedAt?: string;
  updatedAt: string;
}

function newId(): string {
  return `k_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const useKhatmaStore = create<KhatmaState>()(
  persist(
    (set, get) => ({
      khatmas: [],
      pendingRemoteDeletes: [],

      createKhatma: ({ title, targetDays }) => {
        const now = new Date().toISOString();
        const khatma: Khatma = {
          id: newId(),
          title: title.trim() || "ختمة جديدة",
          targetDays: Math.max(1, Math.min(365, Math.round(targetDays))),
          startDate: now,
          status: "active",
          readPages: [],
          dailyPages: {},
          pausedDays: 0,
          updatedAt: now,
        };
        // Only one active plan at a time keeps auto-progress unambiguous.
        set((state) => ({
          khatmas: [khatma, ...state.khatmas.map((k) => (k.status === "active" ? { ...k, status: "paused" as const, pausedAt: now, updatedAt: now } : k))],
        }));
        return khatma;
      },

      pauseKhatma: (id) =>
        set((state) => ({
          khatmas: state.khatmas.map((k) =>
            k.id === id && k.status === "active" ? { ...k, status: "paused", pausedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : k
          ),
        })),

      resumeKhatma: (id) =>
        set((state) => {
          const now = new Date();
          return {
            khatmas: state.khatmas.map((k) => {
              if (k.id === id && k.status === "paused") {
                const extra = k.pausedAt ? Math.max(0, daysBetween(new Date(k.pausedAt), now)) : 0;
                return { ...k, status: "active", pausedAt: undefined, pausedDays: k.pausedDays + extra, updatedAt: now.toISOString() };
              }
              // Resuming one plan pauses any other active plan.
              if (k.status === "active") return { ...k, status: "paused", pausedAt: now.toISOString(), updatedAt: now.toISOString() };
              return k;
            }),
          };
        }),

      completeKhatma: (id) =>
        set((state) => ({
          khatmas: state.khatmas.map((k) =>
            k.id === id ? { ...k, status: "completed", completedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : k
          ),
        })),

      deleteKhatma: (id) =>
        set((state) => {
          const k = state.khatmas.find((x) => x.id === id);
          return {
            khatmas: state.khatmas.filter((x) => x.id !== id),
            pendingRemoteDeletes: k?.remoteId ? [...state.pendingRemoteDeletes, k.remoteId] : state.pendingRemoteDeletes,
          };
        }),

      recordPageRead: (page) => {
        const active = get().activeKhatma();
        if (!active || page < KHATMA_FIRST_PAGE || page > KHATMA_LAST_PAGE || active.readPages.includes(page)) return;
        const day = localDateKey();
        const readPages = [...active.readPages, page];
        const done = new Set(readPages).size >= KHATMA_TOTAL_PAGES;
        const now = new Date().toISOString();
        set((state) => ({
          khatmas: state.khatmas.map((k) =>
            k.id === active.id
              ? {
                  ...k,
                  readPages,
                  dailyPages: { ...k.dailyPages, [day]: (k.dailyPages[day] ?? 0) + 1 },
                  status: done ? "completed" : k.status,
                  completedAt: done ? now : k.completedAt,
                  updatedAt: now,
                }
              : k
          ),
        }));
      },

      setRemoteId: (id, remoteId) => set((state) => ({ khatmas: state.khatmas.map((k) => (k.id === id ? { ...k, remoteId } : k)) })),

      mergeRemote: (remote) =>
        set((state) => {
          const byRemote = new Map(state.khatmas.filter((k) => k.remoteId).map((k) => [k.remoteId!, k]));
          const merged = state.khatmas.map((k) => {
            const r = k.remoteId ? remote.find((x) => x._id === k.remoteId) : undefined;
            if (!r) return k;
            const pages = [...new Set([...k.readPages, ...(r.readPages ?? [])])].filter((p) => p >= KHATMA_FIRST_PAGE && p <= KHATMA_LAST_PAGE);
            const remoteNewer = new Date(r.updatedAt) > new Date(k.updatedAt);
            const status = (["active", "paused", "completed"].includes(r.status) && remoteNewer ? r.status : k.status) as KhatmaStatus;
            return { ...k, readPages: pages, status, pausedDays: Math.max(k.pausedDays, r.pausedDays ?? 0) };
          });
          const added: Khatma[] = remote
            .filter((r) => !byRemote.has(r._id) && !state.pendingRemoteDeletes.includes(r._id) && ["active", "paused", "completed"].includes(r.status))
            .map((r) => ({
              id: newId(),
              remoteId: r._id,
              title: r.title,
              targetDays: r.targetDays ?? 30,
              startDate: r.startDate,
              // Never let a plan pulled from another device silently replace the active one here.
              status: (r.status === "active" && merged.some((k) => k.status === "active") ? "paused" : r.status) as KhatmaStatus,
              readPages: (r.readPages ?? []).filter((p) => p >= KHATMA_FIRST_PAGE && p <= KHATMA_LAST_PAGE),
              dailyPages: {},
              pausedDays: r.pausedDays ?? 0,
              completedAt: r.completedAt,
              updatedAt: r.updatedAt,
            }));
          return { khatmas: [...merged, ...added] };
        }),

      clearPendingDelete: (remoteId) => set((state) => ({ pendingRemoteDeletes: state.pendingRemoteDeletes.filter((x) => x !== remoteId) })),

      activeKhatma: () => get().khatmas.find((k) => k.status === "active"),
    }),
    {
      name: "noor-khatma-store",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ khatmas: state.khatmas, pendingRemoteDeletes: state.pendingRemoteDeletes }),
    }
  )
);

export default useKhatmaStore;
