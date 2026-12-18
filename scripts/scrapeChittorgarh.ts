import 'dotenv/config';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IpoRecord, LiveSyncResult } from '../src/types/ipo.ts';
import { syncLiveIposFromSources } from './liveIpoScraper.ts';
import { writeSeoFiles } from './seoAssets.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const CACHE_PATH = path.join(PUBLIC_DIR, 'data/live-ipos.json');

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
  await writeSeoFiles(PUBLIC_DIR, result.records);

  console.log(
    `[scrapeChittorgarh] Synced ${result.activeCount} active IPOs -> ${CACHE_PATH}`,
  );
  console.log(
    `[scrapeChittorgarh] Updated ${result.recentListings?.length ?? 0} recent listing scorecard entries & sitemap.xml.`,
  );
  console.log(
    `[scrapeChittorgarh] Auto-excluded ${result.removedListedNames.length} Listed IPO(s).`,
  );
}

main().catch((err) => {
  console.error('[scrapeChittorgarh] Sync failed:', err);
  process.exitCode = 1;
});
