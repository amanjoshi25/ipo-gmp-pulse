import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { GmpSnapshotModal } from '@/components/GmpSnapshotModal';
import { IpoFormModal } from '@/components/IpoFormModal';
import {
  IpoContext,
  type BannerNotice,
  type IpoContextValue,
} from '@/context/ipoStore';
import {
  fetchCachedRecentListings,
  getIstScheduleInfo,
  getSavedRecentListings,
  getSavedSyncMeta,
  syncRepositoryWithLiveFeed,
} from '@/services/liveSync';
import { getIpoRepository, getStorageMode } from '@/services/storage';
import type { IpoRecord, RecentListingRecord } from '@/types/ipo';

export function IpoProvider({ children }: { children: ReactNode }) {
  const repo = useMemo(() => getIpoRepository(), []);
  const storageMode = useMemo(() => getStorageMode(), []);

  const [ipos, setIpos] = useState<IpoRecord[]>([]);
  const [recentListings, setRecentListings] = useState<RecentListingRecord[]>(
    () => getSavedRecentListings(),
  );
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(
    () => getSavedSyncMeta().lastSyncAt,
  );
  const [nextSlotLabel, setNextSlotLabel] = useState<string>(
    () => getIstScheduleInfo().nextSlotLabel,
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingIpo, setEditingIpo] = useState<IpoRecord | null>(null);
  const [snapshotIpo, setSnapshotIpo] = useState<IpoRecord | null>(null);
  const [notice, setNotice] = useState<BannerNotice | null>(null);

  const showNotice = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
  }, []);

  const dismissNotice = useCallback(() => setNotice(null), []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const reload = useCallback(async () => {
    const data = await repo.getAll();
    setIpos(data);
    setRecentListings(getSavedRecentListings());
  }, [repo]);

  const runLiveSync = useCallback(
    async (force: boolean) => {
      setSyncing(true);
      try {
        const outcome = await syncRepositoryWithLiveFeed(repo, { force });
        if (!outcome.skipped && outcome.result) {
          await reload();
          if (outcome.result.recentListings) {
            setRecentListings(outcome.result.recentListings);
          }
          setLastSyncAt(outcome.result.syncedAt);
          setNextSlotLabel(getIstScheduleInfo().nextSlotLabel);
          showNotice(
            'success',
            `Synced ${outcome.result.activeCount} live IPOs · Auto-removed ${outcome.result.removedListedNames.length} Listed IPOs.`,
          );
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Live IPO sync failed.';
        if (force) showNotice('error', msg);
      } finally {
        setSyncing(false);
      }
    },
    [repo, reload, showNotice],
  );

  useEffect(() => {
    let active = true;
    repo
      .getAll()
      .then((data) => {
        if (!active) return;
        setIpos(data);
        setLoading(false);
        return syncRepositoryWithLiveFeed(repo, { force: false });
      })
      .then((outcome) => {
        if (!active) return;
        if (outcome && !outcome.skipped && outcome.result) {
          setLastSyncAt(outcome.result.syncedAt);
          setNextSlotLabel(getIstScheduleInfo().nextSlotLabel);
          if (outcome.result.recentListings) {
            setRecentListings(outcome.result.recentListings);
          }
          showNotice(
            'success',
            `Loaded ${outcome.result.activeCount} live IPOs · Auto-removed ${outcome.result.removedListedNames.length} Listed IPOs.`,
          );
          return reload();
        }
        if (getSavedRecentListings().length === 0) {
          return fetchCachedRecentListings().then((list) => {
            if (active && list.length > 0) setRecentListings(list);
          });
        }
        return undefined;
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [repo, reload, showNotice]);

  useEffect(() => {
    const schedule = getIstScheduleInfo();
    const timer = window.setTimeout(() => {
      void runLiveSync(true);
    }, schedule.msUntilNextSlot);
    return () => window.clearTimeout(timer);
  }, [lastSyncAt, runLiveSync]);

  const saveIpo = useCallback(
    async (ipo: IpoRecord) => {
      const saved = await repo.save(ipo);
      await reload();
      showNotice('success', `Saved "${saved.name}".`);
      return saved;
    },
    [repo, reload, showNotice],
  );

  const deleteIpo = useCallback(
    async (ipo: IpoRecord) => {
      await repo.delete(ipo.id);
      await reload();
      showNotice('success', `Removed "${ipo.name}" from tracker.`);
    },
    [repo, reload, showNotice],
  );

  const logSnapshot = useCallback(
    async (ipoId: string, newGmp: number) => {
      const updated = await repo.appendGmpSnapshot(ipoId, newGmp, 'manual');
      await reload();
      showNotice(
        'success',
        `Logged GMP snapshot ₹${newGmp} for "${updated.name}".`,
      );
    },
    [repo, reload, showNotice],
  );

  const exportJson = useCallback(async () => {
    try {
      const json = await repo.exportJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ipo-gmp-pulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showNotice('success', 'Exported tracked IPOs to JSON.');
    } catch (err) {
      showNotice('error', err instanceof Error ? err.message : 'Export failed.');
    }
  }, [repo, showNotice]);

  const importJsonFile = useCallback(
    async (file: File) => {
      try {
        const raw = await file.text();
        const merged = await repo.importJson(raw);
        await reload();
        showNotice(
          'success',
          `Imported JSON successfully (${merged.length} total IPOs).`,
        );
      } catch (err) {
        showNotice(
          'error',
          err instanceof Error ? err.message : 'Invalid JSON file.',
        );
      }
    },
    [repo, reload, showNotice],
  );

  const value: IpoContextValue = useMemo(
    () => ({
      ipos,
      recentListings,
      loading,
      syncing,
      lastSyncAt,
      nextSlotLabel,
      storageMode,
      notice,
      dismissNotice,
      syncNow: () => runLiveSync(true),
      saveIpo,
      deleteIpo,
      logSnapshot,
      openAddModal: () => {
        setEditingIpo(null);
        setFormOpen(true);
      },
      openEditModal: (ipo) => {
        setEditingIpo(ipo);
        setFormOpen(true);
      },
      openSnapshotModal: (ipo) => setSnapshotIpo(ipo),
      exportJson,
      importJsonFile,
    }),
    [
      ipos,
      recentListings,
      loading,
      syncing,
      lastSyncAt,
      nextSlotLabel,
      storageMode,
      notice,
      dismissNotice,
      runLiveSync,
      saveIpo,
      deleteIpo,
      logSnapshot,
      exportJson,
      importJsonFile,
    ],
  );

  return (
    <IpoContext.Provider value={value}>
      {children}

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
        onSave={async (ipo) => {
          await saveIpo(ipo);
        }}
      />

      <GmpSnapshotModal
        ipo={snapshotIpo}
        onClose={() => setSnapshotIpo(null)}
        onSubmit={logSnapshot}
      />
    </IpoContext.Provider>
  );
}
