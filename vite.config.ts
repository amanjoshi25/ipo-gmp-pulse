import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import type { IpoRecord, LiveSyncResult } from './src/types/ipo.ts';

const PROJECT_ROOT = fileURLToPath(new URL('.', import.meta.url));
const CACHE_PATH = path.resolve(PROJECT_ROOT, 'public/data/live-ipos.json');

async function readCacheFile(): Promise<LiveSyncResult | null> {
  try {
    const raw = await readFile(CACHE_PATH, 'utf8');
    return JSON.parse(raw) as LiveSyncResult;
  } catch {
    return null;
  }
}

function liveIpoSyncPlugin(): Plugin {
  return {
    name: 'live-ipo-sync-api',
    configureServer(server) {
      server.middlewares.use('/api/live-ipos', async (req, res, next) => {
        if (req.method !== 'GET') return next();
        try {
          const cached = await readCacheFile();
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify(
              cached ?? {
                syncedAt: null,
                activeCount: 0,
                removedListedNames: [],
                records: [],
              },
            ),
          );
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Failed to read cache',
            }),
          );
        }
      });

      server.middlewares.use('/api/sync-live-ipos', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const rawBody = Buffer.concat(chunks).toString('utf8').trim();
          let existingRecords: IpoRecord[] = [];
          if (rawBody) {
            const parsed = JSON.parse(rawBody) as { existingRecords?: IpoRecord[] };
            if (Array.isArray(parsed.existingRecords)) {
              existingRecords = parsed.existingRecords;
            }
          }
          if (existingRecords.length === 0) {
            const cached = await readCacheFile();
            if (cached?.records) existingRecords = cached.records;
          }

          const mod = await server.ssrLoadModule('/scripts/liveIpoScraper.ts');
          const seoMod = await server.ssrLoadModule('/scripts/seoAssets.ts');
          const syncFn = mod.syncLiveIposFromSources as (
            existing: IpoRecord[],
          ) => Promise<LiveSyncResult>;
          const writeSeo = seoMod.writeSeoFiles as (
            publicDir: string,
            records: IpoRecord[],
          ) => Promise<void>;
          const result = await syncFn(existingRecords);

          await mkdir(path.dirname(CACHE_PATH), { recursive: true });
          await writeFile(CACHE_PATH, JSON.stringify(result, null, 2), 'utf8');
          await writeSeo(path.resolve(PROJECT_ROOT, 'public'), result.records);

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Live sync failed',
            }),
          );
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), liveIpoSyncPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
