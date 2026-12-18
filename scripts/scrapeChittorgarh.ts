import 'dotenv/config';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IpoRecord, LiveSyncResult } from '../src/types/ipo.ts';
import { syncLiveIposFromSources } from './liveIpoScraper.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_PATH = path.resolve(__dirname, '../public/data/live-ipos.json');

async function readExistingCache(): Promise<IpoRecord[]> {
  try {
    const raw = await readFile(CACHE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LiveSyncResult>;
    return Array.isArray(parsed.records) ? parsed.records : [];
  } catch {
    return [];
  }
}

async function main(): Promise<void> {
  console.log('[scrapeChittorgarh] Fetching live Upcoming, Open & Closed IPOs + GMP...');
  const existing = await readExistingCache();
  const result = await syncLiveIposFromSources(existing);

  await mkdir(path.dirname(CACHE_PATH), { recursive: true });
  await writeFile(CACHE_PATH, JSON.stringify(result, null, 2), 'utf8');

  console.log(
    `[scrapeChittorgarh] Synced ${result.activeCount} active IPOs -> ${CACHE_PATH}`,
  );
  console.log(
    `[scrapeChittorgarh] Auto-excluded ${result.removedListedNames.length} Listed IPO(s).`,
  );

  // TODO(Phase 2 Firestore Admin): Upsert `result.records` to Firestore `ipos` collection
  // and delete any Listed docs when FIREBASE_SERVICE_ACCOUNT_JSON is configured.
}

main().catch((err) => {
  console.error('[scrapeChittorgarh] Sync failed:', err);
  process.exitCode = 1;
});
