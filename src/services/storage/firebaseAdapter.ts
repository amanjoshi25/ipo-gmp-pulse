import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { IpoRepository } from '@/services/storage/IpoRepository';
import type { DataSource, IpoRecord } from '@/types/ipo';

const COLLECTION_NAME = 'ipos';

function getFirestoreClient(): Firestore {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID;

  if (!apiKey || !projectId) {
    throw new Error(
      'Firebase storage mode is active, but VITE_FIREBASE_API_KEY / VITE_FIREBASE_PROJECT_ID are missing. Check your .env file.',
    );
  }

  let app: FirebaseApp;
  const existingApps = getApps();
  if (existingApps.length > 0) {
    app = existingApps[0];
  } else {
    app = initializeApp({
      apiKey,
      authDomain,
      projectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId,
    });
  }

  return getFirestore(app);
}

/**
 * Phase 2 Firestore repository scaffold (compatible with Firebase Spark Free Tier).
 * Activated when VITE_STORAGE_MODE=firebase.
 */
export const firebaseAdapter: IpoRepository = {
  async getAll(): Promise<IpoRecord[]> {
    const db = getFirestoreClient();
    const snapshot = await getDocs(collection(db, COLLECTION_NAME));
    const records = snapshot.docs.map((docSnap) => docSnap.data() as IpoRecord);
    return records.sort(
      (a, b) =>
        new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime(),
    );
  },

  async save(ipo: IpoRecord): Promise<IpoRecord> {
    const db = getFirestoreClient();
    const now = new Date().toISOString();
    const normalized: IpoRecord = {
      ...ipo,
      lastUpdated: ipo.lastUpdated || now,
      gmpHistory:
        ipo.gmpHistory.length > 0
          ? ipo.gmpHistory
          : [{ timestamp: now, gmp: ipo.currentGmp, source: ipo.source }],
    };

    await setDoc(doc(db, COLLECTION_NAME, normalized.id), normalized, {
      merge: true,
    });
    return normalized;
  },

  async delete(id: string): Promise<void> {
    const db = getFirestoreClient();
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  },

  async appendGmpSnapshot(
    id: string,
    gmp: number,
    source: DataSource = 'manual',
  ): Promise<IpoRecord> {
    const db = getFirestoreClient();
    const ref = doc(db, COLLECTION_NAME, id);
    const snap = await getDoc(ref);

    if (!snap.exists()) {
      throw new Error(`IPO with id "${id}" not found in Firestore.`);
    }

    const existing = snap.data() as IpoRecord;
    const now = new Date().toISOString();
    const updated: IpoRecord = {
      ...existing,
      currentGmp: gmp,
      source,
      lastUpdated: now,
      gmpHistory: [
        ...(existing.gmpHistory ?? []),
        { timestamp: now, gmp, source },
      ],
    };

    await setDoc(ref, updated, { merge: true });
    return updated;
  },

  async exportJson(): Promise<string> {
    const records = await this.getAll();
    return JSON.stringify(records, null, 2);
  },

  async importJson(rawJson: string): Promise<IpoRecord[]> {
    const parsed: unknown = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) {
      throw new Error('Imported JSON must be an array of IPO records.');
    }

    const db = getFirestoreClient();
    const batch = writeBatch(db);
    const records = parsed as IpoRecord[];

    for (const record of records) {
      if (record && typeof record.id === 'string') {
        batch.set(doc(db, COLLECTION_NAME, record.id), record, { merge: true });
      }
    }

    await batch.commit();
    return this.getAll();
  },
};
