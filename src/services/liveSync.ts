import type { IpoRepository } from '@/services/storage/IpoRepository';
import type {
  IpoRecord,
  LiveSyncResult,
  RecentListingRecord,
} from '@/types/ipo';

const LAST_SYNC_SLOT_KEY = 'gmp_live_last_sync_slot_v1';
const LAST_SYNC_AT_KEY = 'gmp_live_last_sync_at_v1';
const LAST_REMOVED_COUNT_KEY = 'gmp_live_last_removed_count_v1';
const RECENT_LISTINGS_KEY = 'gmp_live_recent_listings_v1';

export interface IstScheduleInfo {
  currentSlotKey: string;
  nextSlotLabel: string;
  msUntilNextSlot: number;
}

function getIstDateParts(date: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateStr: string;
} {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: string) =>
    Number.parseInt(parts.find((p) => p.type === type)?.value ?? '0', 10);

  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = get('hour') % 24;
  const minute = get('minute');
  const second = get('second');
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStr = `${year}-${pad(month)}-${pad(day)}`;

  return { year, month, day, hour, minute, second, dateStr };
}

/**
 * Computes the active 10:00 AM / 6:00 PM IST sync slot key and countdown to the next slot.
 */
export function getIstScheduleInfo(now = new Date()): IstScheduleInfo {
  const ist = getIstDateParts(now);

  let currentSlotKey: string;
  let nextSlotLabel: string;
  let msUntilNextSlot: number;

  const currentTotalSeconds = ist.hour * 3600 + ist.minute * 60 + ist.second;
  const tenAmSeconds = 10 * 3600;
  const sixPmSeconds = 18 * 3600;
  const daySeconds = 24 * 3600;

  if (ist.hour >= 18) {
    currentSlotKey = `${ist.dateStr}@18:00`;
    nextSlotLabel = 'Tomorrow 10:00 AM IST';
    msUntilNextSlot = (daySeconds - currentTotalSeconds + tenAmSeconds) * 1000;
  } else if (ist.hour >= 10) {
    currentSlotKey = `${ist.dateStr}@10:00`;
    nextSlotLabel = 'Today 6:00 PM IST';
    msUntilNextSlot = (sixPmSeconds - currentTotalSeconds) * 1000;
  } else {
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const yIst = getIstDateParts(yesterday);
    currentSlotKey = `${yIst.dateStr}@18:00`;
    nextSlotLabel = 'Today 10:00 AM IST';
    msUntilNextSlot = (tenAmSeconds - currentTotalSeconds) * 1000;
  }

  return {
    currentSlotKey,
    nextSlotLabel,
    msUntilNextSlot: Math.max(5_000, msUntilNextSlot),
  };
}

export function getSavedSyncMeta(): {
  lastSyncAt: string | null;
  lastSyncSlot: string | null;
  lastRemovedCount: number;
} {
  return {
    lastSyncAt: localStorage.getItem(LAST_SYNC_AT_KEY),
    lastSyncSlot: localStorage.getItem(LAST_SYNC_SLOT_KEY),
    lastRemovedCount: Number.parseInt(
      localStorage.getItem(LAST_REMOVED_COUNT_KEY) ?? '0',
      10,
    ),
  };
}

export function getSavedRecentListings(): RecentListingRecord[] {
  const raw = localStorage.getItem(RECENT_LISTINGS_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RecentListingRecord[]) : [];
  } catch {
    return [];
  }
}

export async function fetchCachedRecentListings(): Promise<
  RecentListingRecord[]
> {
  try {
    const res = await fetch('/data/live-ipos.json', { cache: 'no-store' });
    if (!res.ok) return getSavedRecentListings();
    const data = (await res.json()) as Partial<LiveSyncResult>;
    if (Array.isArray(data.recentListings)) {
      localStorage.setItem(
        RECENT_LISTINGS_KEY,
        JSON.stringify(data.recentListings),
      );
      return data.recentListings;
    }
  } catch {
    // Fallback to local cache
  }
  return getSavedRecentListings();
}

function mergeStaticSnapshot(
  snapshot: LiveSyncResult,
  existingRecords: IpoRecord[],
): LiveSyncResult {
  const activeIds = new Set(snapshot.records.map((r) => r.id));
  const listedSet = new Set(
    snapshot.removedListedNames.map((n) => n.toLowerCase()),
  );
  const existingById = new Map(existingRecords.map((r) => [r.id, r]));

  const mergedScraped = snapshot.records.map((liveRec) => {
    const prev = existingById.get(liveRec.id);
    if (!prev) return liveRec;

    const mergedHistory = [...prev.gmpHistory];
    for (const snap of liveRec.gmpHistory) {
      if (!mergedHistory.some((h) => h.timestamp === snap.timestamp)) {
        mergedHistory.push(snap);
      }
    }

    return {
      ...liveRec,
      valuation: {
        ...liveRec.valuation,
        peerAvgPB: prev.valuation.peerAvgPB ?? liveRec.valuation.peerAvgPB,
        gnpa: prev.valuation.gnpa ?? liveRec.valuation.gnpa,
      },
      gmpHistory: mergedHistory,
    };
  });

  const preservedManual: IpoRecord[] = [];
  const removedListedNames = [...snapshot.removedListedNames];

  for (const prev of existingRecords) {
    if (prev.isSample) continue;
    if (prev.source === 'manual') {
      if (!activeIds.has(prev.id)) {
        preservedManual.push(prev);
      }
      continue;
    }

    if (!activeIds.has(prev.id) || listedSet.has(prev.name.toLowerCase())) {
      if (!removedListedNames.includes(prev.name)) {
        removedListedNames.push(prev.name);
      }
    }
  }

  return {
    syncedAt: snapshot.syncedAt || new Date().toISOString(),
    activeCount: mergedScraped.length,
    removedListedNames,
    records: [...mergedScraped, ...preservedManual],
    recentListings: snapshot.recentListings,
  };
}

async function fetchLiveSyncPayload(
  existingRecords: IpoRecord[],
): Promise<LiveSyncResult> {
  // 1. Try Vite dev server live scraper endpoint first
  try {
    const res = await fetch('/api/sync-live-ipos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ existingRecords }),
    });
    if (res.ok) {
      const data = (await res.json()) as LiveSyncResult;
      if (Array.isArray(data.records)) {
        return data;
      }
    }
  } catch {
    // Fall through to static cache snapshot
  }

  // 2. Fallback to static JSON cache generated by npm run sync:local / GitHub Actions
  const cacheRes = await fetch('/data/live-ipos.json', { cache: 'no-store' });
  if (!cacheRes.ok) {
    throw new Error('Unable to reach live IPO sync endpoint or cached feed.');
  }
  const snapshot = (await cacheRes.json()) as LiveSyncResult;
  return mergeStaticSnapshot(snapshot, existingRecords);
}

/**
 * Syncs repository with live Upcoming/Open/Closed IPOs & GMP, removes Listed scraped IPOs,
 * caches the recent listings scorecard, and records the active 10:00 AM / 6:00 PM IST slot.
 */
export async function syncRepositoryWithLiveFeed(
  repo: IpoRepository,
  options?: { force?: boolean },
): Promise<{
  skipped: boolean;
  result?: LiveSyncResult;
}> {
  const schedule = getIstScheduleInfo();
  const existing = await repo.getAll();
  const hasLiveScraperData = existing.some((r) => r.source === 'scraper');
  const lastSlot = localStorage.getItem(LAST_SYNC_SLOT_KEY);

  if (
    !options?.force &&
    hasLiveScraperData &&
    lastSlot === schedule.currentSlotKey
  ) {
    return { skipped: true };
  }

  const result = await fetchLiveSyncPayload(existing);
  const keepIds = new Set(result.records.map((r) => r.id));

  for (const prev of existing) {
    if (!keepIds.has(prev.id)) {
      await repo.delete(prev.id);
    }
  }

  for (const rec of result.records) {
    await repo.save(rec);
  }

  localStorage.setItem(LAST_SYNC_SLOT_KEY, schedule.currentSlotKey);
  localStorage.setItem(LAST_SYNC_AT_KEY, result.syncedAt);
  localStorage.setItem(
    LAST_REMOVED_COUNT_KEY,
    String(result.removedListedNames.length),
  );
  if (Array.isArray(result.recentListings)) {
    localStorage.setItem(
      RECENT_LISTINGS_KEY,
      JSON.stringify(result.recentListings),
    );
  }

  return { skipped: false, result };
}
