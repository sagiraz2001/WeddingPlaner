import {
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  Unsubscribe,
} from 'firebase/firestore';
import { createDefaultAlcoholState, createDefaultState } from '../data/defaults';
import {
  AlcoholState,
  ExpenseItem,
  GiftItem,
  GuestItem,
  SimulationParams,
  VendorItem,
  VenueParams,
  WeddingState,
} from '../types';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';

export const CLOUD_SESSION_STORAGE_KEY = 'wedding-budget-cloud-session-v1';

export interface CloudSession {
  weddingCode: string;
  pinHash: string;
}

export interface FirestoreBudgetDoc {
  pinHash: string;
  updatedAt: string;
  updatedBy?: string;
  coupleInfo: {
    coupleNames: string;
    weddingDate: string;
  };
  simulator: SimulationParams;
  venue: VenueParams;
  expenses: ExpenseItem[];
  vendors: VendorItem[];
  gifts?: GiftItem[];
  guests?: GuestItem[];
  alcohol?: AlcoholState;
}

export function normalizeWeddingCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

/**
 * Client-side SHA-256 hash of `weddingCode + PIN`
 */
export async function hashWeddingPin(
  weddingCode: string,
  pin: string
): Promise<string> {
  const normalizedCode = normalizeWeddingCode(weddingCode);
  const input = `${normalizedCode}${pin.trim()}`;

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // Fallback deterministic hash if Web Crypto API is unavailable
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (
    (h2 >>> 0).toString(16).padStart(8, '0') +
    (h1 >>> 0).toString(16).padStart(8, '0')
  );
}

function generateRandomCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `WED-${num}`;
}

export function stateToFirestoreDoc(
  state: WeddingState,
  pinHash: string,
  clientId: string
): FirestoreBudgetDoc {
  return {
    pinHash,
    updatedAt: new Date().toISOString(),
    updatedBy: clientId,
    coupleInfo: {
      coupleNames: state.coupleNames,
      weddingDate: state.weddingDate,
    },
    simulator: state.simulation,
    venue: state.venue,
    expenses: state.expenses,
    vendors: state.vendors,
    gifts: state.gifts,
    guests: state.guests,
    alcohol: state.alcohol,
  };
}

export function firestoreDocToState(docData: FirestoreBudgetDoc): WeddingState {
  const defaults = createDefaultState();
  const defaultAlcohol = createDefaultAlcoholState();
  return {
    coupleNames: docData.coupleInfo?.coupleNames ?? defaults.coupleNames,
    weddingDate: docData.coupleInfo?.weddingDate ?? defaults.weddingDate,
    simulation: {
      ...defaults.simulation,
      ...(docData.simulator || {}),
    },
    venue: {
      ...defaults.venue,
      ...(docData.venue || {}),
    },
    expenses:
      Array.isArray(docData.expenses) && docData.expenses.length > 0
        ? docData.expenses
        : defaults.expenses,
    vendors: Array.isArray(docData.vendors) ? docData.vendors : [],
    gifts: Array.isArray(docData.gifts) ? docData.gifts : [],
    guests: Array.isArray(docData.guests) ? docData.guests : [],
    alcohol:
      docData.alcohol &&
      Array.isArray(docData.alcohol.items) &&
      docData.alcohol.items.length > 0
        ? { ...defaultAlcohol, ...docData.alcohol }
        : defaultAlcohol,
    lastUpdated: docData.updatedAt || new Date().toISOString(),
  };
}

export function loadCloudSession(): CloudSession | null {
  try {
    const raw = localStorage.getItem(CLOUD_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CloudSession>;
    if (
      typeof parsed.weddingCode === 'string' &&
      parsed.weddingCode.trim() &&
      typeof parsed.pinHash === 'string' &&
      parsed.pinHash.trim()
    ) {
      return {
        weddingCode: normalizeWeddingCode(parsed.weddingCode),
        pinHash: parsed.pinHash,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCloudSession(session: CloudSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(CLOUD_SESSION_STORAGE_KEY);
    } else {
      localStorage.setItem(CLOUD_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch (err) {
    console.error('Failed to persist cloud session:', err);
  }
}

export function getShareLink(weddingCode: string): string {
  const code = normalizeWeddingCode(weddingCode);
  const url = new URL(window.location.href);
  url.searchParams.set('code', code);
  return url.toString();
}

export function getCodeFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    return code ? normalizeWeddingCode(code) : null;
  } catch {
    return null;
  }
}

export async function createCloudBudget(
  state: WeddingState,
  pin: string,
  clientId: string
): Promise<CloudSession> {
  if (!isFirebaseConfigured()) {
    throw new Error('שירות הענן אינו מוגדר עדיין בסביבה זו.');
  }
  const db = getFirestoreDb();
  if (!db) {
    throw new Error('לא ניתן להתחבר ל-Firestore.');
  }
  if (!isValidPin(pin)) {
    throw new Error('יש להזין קוד סודי בן 4 ספרות בלבד.');
  }

  // Find a unique WED-XXXX code
  let weddingCode = generateRandomCode();
  for (let attempt = 0; attempt < 6; attempt++) {
    const ref = doc(db, 'budgets', weddingCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) break;
    weddingCode = generateRandomCode();
  }

  const pinHash = await hashWeddingPin(weddingCode, pin);
  const payload = stateToFirestoreDoc(state, pinHash, clientId);
  await setDoc(doc(db, 'budgets', weddingCode), payload);

  return { weddingCode, pinHash };
}

export async function loadCloudBudget(
  rawCode: string,
  pin: string
): Promise<{ session: CloudSession; state: WeddingState }> {
  if (!isFirebaseConfigured()) {
    throw new Error('שירות הענן אינו מוגדר עדיין בסביבה זו.');
  }
  const db = getFirestoreDb();
  if (!db) {
    throw new Error('לא ניתן להתחבר ל-Firestore.');
  }

  const weddingCode = normalizeWeddingCode(rawCode);
  if (!weddingCode) {
    throw new Error('יש להזין קוד חתונה.');
  }
  if (!isValidPin(pin)) {
    throw new Error('יש להזין קוד PIN בן 4 ספרות.');
  }

  const snap = await getDoc(doc(db, 'budgets', weddingCode));
  if (!snap.exists()) {
    throw new Error(`לא נמצא תקציב עם הקוד ${weddingCode}.`);
  }

  const data = snap.data() as FirestoreBudgetDoc;
  const computedHash = await hashWeddingPin(weddingCode, pin);
  if (data.pinHash !== computedHash) {
    throw new Error('קוד ה-PIN שגוי. נסו שנית.');
  }

  return {
    session: { weddingCode, pinHash: computedHash },
    state: firestoreDocToState(data),
  };
}

export async function verifyCloudSession(
  session: CloudSession
): Promise<WeddingState | null> {
  const db = getFirestoreDb();
  if (!db) return null;

  try {
    const snap = await getDoc(doc(db, 'budgets', session.weddingCode));
    if (!snap.exists()) return null;
    const data = snap.data() as FirestoreBudgetDoc;
    if (data.pinHash !== session.pinHash) return null;
    return firestoreDocToState(data);
  } catch {
    return null;
  }
}

export async function saveCloudBudget(
  session: CloudSession,
  state: WeddingState,
  clientId: string
): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;

  const payload = stateToFirestoreDoc(state, session.pinHash, clientId);
  await setDoc(doc(db, 'budgets', session.weddingCode), payload);
}

export function subscribeToCloudBudget(
  session: CloudSession,
  clientId: string,
  onRemoteState: (state: WeddingState) => void,
  onError?: (err: Error) => void
): Unsubscribe | null {
  const db = getFirestoreDb();
  if (!db) return null;

  const ref = doc(db, 'budgets', session.weddingCode);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as FirestoreBudgetDoc;
      if (data.pinHash !== session.pinHash) return;
      // Ignore our own echoed writes to prevent slider jitter
      if (data.updatedBy && data.updatedBy === clientId) return;
      onRemoteState(firestoreDocToState(data));
    },
    (err) => {
      console.error('Firestore onSnapshot error:', err);
      onError?.(err);
    }
  );
}
