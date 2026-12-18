import type { IpoRepository } from '@/services/storage/IpoRepository';
import { localStorageAdapter } from '@/services/storage/localStorageAdapter';
import type { StorageMode } from '@/types/ipo';

export function getStorageMode(): StorageMode {
  const configured = import.meta.env.VITE_STORAGE_MODE;
  return configured === 'firebase' ? 'firebase' : 'local';
}

/**
 * Returns the active storage repository.
 * Firebase Firestore is dynamically imported only when VITE_STORAGE_MODE=firebase
 * so Phase 1 keeps a minimal bundle.
 */
export function getIpoRepository(): IpoRepository {
  if (getStorageMode() !== 'firebase') {
    return localStorageAdapter;
  }

  return {
    async getAll() {
      const { firebaseAdapter } = await import(
        '@/services/storage/firebaseAdapter'
      );
      return firebaseAdapter.getAll();
    },
    async save(ipo) {
      const { firebaseAdapter } = await import(
        '@/services/storage/firebaseAdapter'
      );
      return firebaseAdapter.save(ipo);
    },
    async delete(id) {
      const { firebaseAdapter } = await import(
        '@/services/storage/firebaseAdapter'
      );
      return firebaseAdapter.delete(id);
    },
    async appendGmpSnapshot(id, gmp, source) {
      const { firebaseAdapter } = await import(
        '@/services/storage/firebaseAdapter'
      );
      return firebaseAdapter.appendGmpSnapshot(id, gmp, source);
    },
    async exportJson() {
      const { firebaseAdapter } = await import(
        '@/services/storage/firebaseAdapter'
      );
      return firebaseAdapter.exportJson();
    },
    async importJson(rawJson) {
      const { firebaseAdapter } = await import(
        '@/services/storage/firebaseAdapter'
      );
      return firebaseAdapter.importJson(rawJson);
    },
  };
}

export type { IpoRepository } from '@/services/storage/IpoRepository';
