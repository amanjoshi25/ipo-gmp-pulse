import {
  AlertTriangle,
  Clock,
  Database,
  Download,
  Eraser,
  Plus,
  RefreshCw,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { GmpSnapshotModal } from '@/components/GmpSnapshotModal';
import { IpoDetailPanel } from '@/components/IpoDetailPanel';
import { IpoFormModal } from '@/components/IpoFormModal';
import { IpoTable } from '@/components/IpoTable';
import { QuickCalculator } from '@/components/QuickCalculator';
import { SAMPLE_SVATANTRA_ID } from '@/data/seedIpos';
import {
  getIstScheduleInfo,
  getSavedSyncMeta,
  syncRepositoryWithLiveFeed,
} from '@/services/liveSync';
import { getIpoRepository, getStorageMode } from '@/services/storage';
import type { IpoCategory, IpoRecord, IpoStatus } from '@/types/ipo';

interface BannerNotice {
  type: 'success' | 'error';
  text: string;
}

function formatIstTime(iso: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function App() {
  const repo = useMemo(() => getIpoRepository(), []);
  const storageMode = useMemo(() => getStorageMode(), []);

  const [ipos, setIpos] = useState<IpoRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(
    () => getSavedSyncMeta().lastSyncAt,
  );
  const [nextSlotLabel, setNextSlotLabel] = useState<string>(
    () => getIstScheduleInfo().nextSlotLabel,
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<IpoStatus | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<IpoCategory | 'All'>('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingIpo, setEditingIpo] = useState<IpoRecord | null>(null);
  const [snapshotIpo, setSnapshotIpo] = useState<IpoRecord | null>(null);
  const [notice, setNotice] = useState<BannerNotice | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const loadIpos = useCallback(async () => {
    try {
      const data = await repo.getAll();
      setIpos(data);
      setSelectedId((prev) => {
        if (prev && data.some((item) => item.id === prev)) return prev;
        return data[0]?.id ?? null;
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load IPOs.';
      showNotice('error', msg);
    } finally {
      setLoading(false);
    }
  }, [repo, showNotice]);

  const runLiveSync = useCallback(
    async (force: boolean) => {
      setSyncing(true);
      try {
        const outcome = await syncRepositoryWithLiveFeed(repo, { force });
        if (!outcome.skipped && outcome.result) {
          await loadIpos();
          setLastSyncAt(outcome.result.syncedAt);
          setNextSlotLabel(getIstScheduleInfo().nextSlotLabel);
          showNotice(
            'success',
            `Synced ${outcome.result.activeCount} live IPOs (Upcoming, Open & Closed) · Auto-removed ${outcome.result.removedListedNames.length} Listed IPOs.`,
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Live IPO sync failed.';
        if (force) {
          showNotice('error', msg);
        }
      } finally {
        setSyncing(false);
      }
    },
    [repo, loadIpos, showNotice],
  );

  // Initial load + automatic sync on startup if current 10 AM / 6 PM IST slot isn't synced yet
  useEffect(() => {
    let active = true;
    repo
      .getAll()
      .then((data) => {
        if (!active) return;
        setIpos(data);
        setSelectedId((prev) => {
          if (prev && data.some((item) => item.id === prev)) return prev;
          return data[0]?.id ?? null;
        });
        setLoading(false);
        return syncRepositoryWithLiveFeed(repo, { force: false });
      })
      .then((outcome) => {
        if (!active || !outcome || outcome.skipped || !outcome.result) return;
        setLastSyncAt(outcome.result.syncedAt);
        setNextSlotLabel(getIstScheduleInfo().nextSlotLabel);
        showNotice(
          'success',
          `Loaded ${outcome.result.activeCount} live Upcoming/Open/Closed IPOs · Auto-removed ${outcome.result.removedListedNames.length} Listed IPOs.`,
        );
        return loadIpos();
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [repo, loadIpos, showNotice]);

  // Auto-trigger twice daily at 10:00 AM and 6:00 PM IST while the dashboard stays open
  useEffect(() => {
    const schedule = getIstScheduleInfo();
    const timer = window.setTimeout(() => {
      void runLiveSync(true);
    }, schedule.msUntilNextSlot);

    return () => window.clearTimeout(timer);
  }, [lastSyncAt, runLiveSync]);

  const filteredIpos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ipos.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (query && !item.name.toLowerCase().includes(query)) return false;
      return true;
    });
  }, [ipos, searchQuery, statusFilter, categoryFilter]);

  const selectedIpo = useMemo(
    () => ipos.find((item) => item.id === selectedId) ?? filteredIpos[0] ?? null,
    [ipos, selectedId, filteredIpos],
  );

  const hasSampleData = useMemo(
    () =>
      ipos.some(
        (item) => item.isSample === true || item.id === SAMPLE_SVATANTRA_ID,
      ),
    [ipos],
  );

  const handleSaveIpo = async (ipo: IpoRecord) => {
    const saved = await repo.save(ipo);
    await loadIpos();
    setSelectedId(saved.id);
    showNotice('success', `Saved "${saved.name}".`);
  };

  const handleDeleteIpo = async (ipo: IpoRecord) => {
    await repo.delete(ipo.id);
    await loadIpos();
    showNotice('success', `Removed "${ipo.name}" from tracker.`);
  };

  const handleLogSnapshot = async (ipoId: string, newGmp: number) => {
    const updated = await repo.appendGmpSnapshot(ipoId, newGmp, 'manual');
    await loadIpos();
    setSelectedId(updated.id);
    showNotice(
      'success',
      `Logged GMP snapshot ₹${newGmp} for "${updated.name}".`,
    );
  };

  const handleClearSample = async () => {
    const sampleItems = ipos.filter(
      (item) => item.isSample === true || item.id === SAMPLE_SVATANTRA_ID,
    );
    for (const item of sampleItems) {
      await repo.delete(item.id);
    }
    await loadIpos();
    showNotice('success', 'Cleared sample seed data.');
  };

  const handleExportJson = async () => {
    try {
      const json = await repo.exportJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `gmp-ipos-backup-${dateStr}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showNotice('success', 'Exported tracked IPOs to JSON.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed.';
      showNotice('error', msg);
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const raw = await file.text();
      const merged = await repo.importJson(raw);
      await loadIpos();
      showNotice(
        'success',
        `Imported JSON successfully (${merged.length} total IPOs).`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON file.';
      showNotice('error', msg);
    }
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <TrendingUp className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  GMP Calculator Live
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                  <Database className="h-3 w-3 text-indigo-600" />
                  {storageMode === 'firebase' ? 'Firestore Live' : 'Local Mode'}
                </span>
              </div>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <span>Last sync: {formatIstTime(lastSyncAt)} IST</span>
                <span>·</span>
                <span>Auto-sync 10 AM &amp; 6 PM IST (Next: {nextSlotLabel})</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncing}
              onClick={() => void runLiveSync(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`}
              />
              {syncing ? 'Syncing Live...' : 'Sync Live IPOs'}
            </button>

            {hasSampleData ? (
              <button
                type="button"
                onClick={handleClearSample}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
              >
                <Eraser className="h-3.5 w-3.5" />
                Clear Sample
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingIpo(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Add IPO
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <div
          role="note"
          aria-label="Investment and data disclaimer"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            <strong className="font-semibold">Disclaimer:</strong> Grey Market
            Premium (GMP) is an unofficial, unregulated indicator and is not
            endorsed by SEBI or exchanges. All IPO dates, GMP figures, and
            valuation metrics are aggregated from third-party public sources
            for informational purposes only—no guarantee of data accuracy or
            listing performance is made. Verify official RHP/DRHP filings on
            NSE/BSE and consult a SEBI-registered advisor before investing.
          </p>
        </div>

        {notice ? (
          <div
            role="status"
            className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
              notice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-rose-200 bg-rose-50 text-rose-900'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="ml-4 font-semibold underline opacity-80 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <QuickCalculator onSaveAsTracked={handleSaveIpo} />

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading live IPOs &amp; GMP...
          </div>
        ) : (
          <>
            <IpoTable
              ipos={filteredIpos}
              selectedId={selectedIpo?.id ?? null}
              searchQuery={searchQuery}
              statusFilter={statusFilter}
              categoryFilter={categoryFilter}
              onSearchChange={setSearchQuery}
              onStatusFilterChange={setStatusFilter}
              onCategoryFilterChange={setCategoryFilter}
              onSelect={(ipo) => setSelectedId(ipo.id)}
              onLogSnapshot={(ipo) => setSnapshotIpo(ipo)}
              onEdit={(ipo) => {
                setEditingIpo(ipo);
                setFormOpen(true);
              }}
              onDelete={handleDeleteIpo}
              onSyncNow={() => void runLiveSync(true)}
            />

            <IpoDetailPanel
              key={
                selectedIpo
                  ? `${selectedIpo.id}-${selectedIpo.currentGmp}`
                  : 'empty'
              }
              ipo={selectedIpo}
              onLogSnapshot={(ipo) => setSnapshotIpo(ipo)}
              onEdit={(ipo) => {
                setEditingIpo(ipo);
                setFormOpen(true);
              }}
            />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-slate-500 sm:px-6">
          GMP Calculator Live · Educational &amp; informational tool only. Data is
          not guaranteed and does not constitute SEBI-registered investment
          advice.
        </div>
      </footer>

      {/* Modals */}
      <IpoFormModal
        key={
          formOpen
            ? editingIpo
              ? `${editingIpo.id}-${editingIpo.lastUpdated}`
              : 'new-ipo'
            : 'closed-ipo'
        }
        open={formOpen}
        editingIpo={editingIpo}
        onClose={() => {
          setFormOpen(false);
          setEditingIpo(null);
        }}
        onSave={handleSaveIpo}
      />

      <GmpSnapshotModal
        ipo={snapshotIpo}
        onClose={() => setSnapshotIpo(null)}
        onSubmit={handleLogSnapshot}
      />
    </div>
  );
}

export default App;
