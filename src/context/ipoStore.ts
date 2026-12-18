import { createContext, useContext } from 'react';
import type { IpoRecord, RecentListingRecord, StorageMode } from '@/types/ipo';

export interface BannerNotice {
  type: 'success' | 'error';
  text: string;
}

export interface IpoContextValue {
  ipos: IpoRecord[];
  recentListings: RecentListingRecord[];
  loading: boolean;
  syncing: boolean;
  lastSyncAt: string | null;
  nextSlotLabel: string;
  storageMode: StorageMode;
  notice: BannerNotice | null;
  dismissNotice: () => void;
  syncNow: () => Promise<void>;
  saveIpo: (ipo: IpoRecord) => Promise<IpoRecord>;
  deleteIpo: (ipo: IpoRecord) => Promise<void>;
  logSnapshot: (ipoId: string, newGmp: number) => Promise<void>;
  openAddModal: () => void;
  openEditModal: (ipo: IpoRecord) => void;
  openSnapshotModal: (ipo: IpoRecord) => void;
  exportJson: () => Promise<void>;
  importJsonFile: (file: File) => Promise<void>;
}

export const IpoContext = createContext<IpoContextValue | null>(null);

export function useIpoStore(): IpoContextValue {
  const ctx = useContext(IpoContext);
  if (!ctx) {
    throw new Error('useIpoStore must be used inside <IpoProvider>.');
  }
  return ctx;
}
