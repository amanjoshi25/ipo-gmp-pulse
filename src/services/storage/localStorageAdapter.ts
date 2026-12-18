import { createSampleIpos } from '@/data/seedIpos';
import type { IpoRepository } from '@/services/storage/IpoRepository';
import type { DataSource, IpoRecord } from '@/types/ipo';

const STORAGE_KEY = 'gmp_live_ipos_v1';
const SEEDED_FLAG_KEY = 'gmp_live_seeded_v1';

function isValidIpoRecord(item: unknown): item is IpoRecord {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.issuePrice === 'number' &&
    typeof candidate.lotSize === 'number' &&
    typeof candidate.currentGmp === 'number' &&
    Array.isArray(candidate.gmpHistory)
  );
}

function readRawRecords(): IpoRecord[] {
  const hasSeeded = localStorage.getItem(SEEDED_FLAG_KEY);
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw && !hasSeeded) {
    const seed = createSampleIpos();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    localStorage.setItem(SEEDED_FLAG_KEY, 'true');
    return seed;
  }

  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidIpoRecord);
  } catch {
    return [];
  }
}

function writeRawRecords(records: IpoRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  localStorage.setItem(SEEDED_FLAG_KEY, 'true');
}

const STATUS_PRIORITY: Record<IpoRecord['status'], number> = {
  Open: 0,
  Upcoming: 1,
  Closed: 2,
  Listed: 3,
};

export const localStorageAdapter: IpoRepository = {
  async getAll(): Promise<IpoRecord[]> {
    const records = readRawRecords();
    return [...records].sort((a, b) => {
      const rankDiff = STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status];
      if (rankDiff !== 0) return rankDiff;
      const aDate = a.dates?.openDate ?? '';
      const bDate = b.dates?.openDate ?? '';
      if (aDate && bDate && aDate !== bDate) {
        return aDate.localeCompare(bDate);
      }
      return (
        new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
      );
    });
  },

  async save(ipo: IpoRecord): Promise<IpoRecord> {
    const records = readRawRecords();
    const now = new Date().toISOString();
    const existingIndex = records.findIndex((item) => item.id === ipo.id);

    const normalized: IpoRecord = {
      ...ipo,
      lastUpdated: ipo.lastUpdated || now,
      gmpHistory:
        ipo.gmpHistory.length > 0
          ? ipo.gmpHistory
          : [{ timestamp: now, gmp: ipo.currentGmp, source: ipo.source }],
    };

    if (existingIndex >= 0) {
      records[existingIndex] = normalized;
    } else {
      records.unshift(normalized);
    }

    writeRawRecords(records);
    return normalized;
  },

  async delete(id: string): Promise<void> {
    const records = readRawRecords().filter((item) => item.id !== id);
    writeRawRecords(records);
  },

  async appendGmpSnapshot(
    id: string,
    gmp: number,
    source: DataSource = 'manual',
  ): Promise<IpoRecord> {
    const records = readRawRecords();
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) {
      throw new Error(`IPO with id "${id}" not found.`);
    }

    const now = new Date().toISOString();
    const target = records[index];
    const updated: IpoRecord = {
      ...target,
      currentGmp: gmp,
      source,
      lastUpdated: now,
      gmpHistory: [
        ...target.gmpHistory,
        {
          timestamp: now,
          gmp,
          source,
        },
      ],
    };

    records[index] = updated;
    writeRawRecords(records);
    return updated;
  },

  async exportJson(): Promise<string> {
    const records = readRawRecords();
    return JSON.stringify(records, null, 2);
  },

  async importJson(rawJson: string): Promise<IpoRecord[]> {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) {
      throw new Error('Imported JSON must be an array of IPO records.');
    }

    const validRecords = parsed.filter(isValidIpoRecord);
    if (validRecords.length === 0 && parsed.length > 0) {
      throw new Error('No valid IPO records found in the imported JSON.');
    }

    const existing = readRawRecords();
    const mergedMap = new Map<string, IpoRecord>();
    for (const item of existing) {
      mergedMap.set(item.id, item);
    }
    for (const item of validRecords) {
      mergedMap.set(item.id, item);
    }

    const merged = Array.from(mergedMap.values());
    writeRawRecords(merged);
    return merged;
  },
};
