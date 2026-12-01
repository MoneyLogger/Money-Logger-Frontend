// Offline outbox.
//
// When the network is down or too slow, new entries (transactions, savings
// add/withdraw, notes) are saved on this device and sent later, oldest first.
// Each entry carries a client-generated UUID (`client_id`); the backend returns
// the existing row when it sees the same id again, so an entry whose first
// attempt timed out but actually reached the server is never saved twice.

import { useSyncExternalStore } from 'react';
import { api, API_REACHABLE_EVENT, ApiError, ApiNote, MoneyType, TxInput, errorMessage, getStoredUser, isNetworkError } from './api';
import { toPaise, fromPaise } from './money';

export type OutboxKind = 'transaction' | 'saving_add' | 'saving_withdraw' | 'note';
export type OutboxStatus = 'pending' | 'syncing' | 'failed';

export interface SavingBody {
  amount: string;
  source: MoneyType;
  note?: string;
  date?: string;
  spent_on?: string;
}

export type NoteBody = Partial<ApiNote> & { title: string; date: string; pin?: boolean };

interface EntryBase {
  /** Also the `client_id` sent to the server. */
  id: string;
  createdAt: string;
  status: OutboxStatus;
  error?: string;
  attempts: number;
}

export type OutboxEntry = EntryBase &
  (
    | { kind: 'transaction'; body: TxInput }
    | { kind: 'saving_add' | 'saving_withdraw'; goalId: number; goalTitle: string; body: SavingBody }
    | { kind: 'note'; body: NoteBody }
  );

export type NewEntry =
  | { kind: 'transaction'; body: TxInput }
  | { kind: 'saving_add' | 'saving_withdraw'; goalId: number; goalTitle: string; body: SavingBody }
  | { kind: 'note'; body: NoteBody };

export interface OutboxState {
  entries: OutboxEntry[];
  /** A sync pass is running. */
  syncing: boolean;
  /** The last attempt couldn't reach the server (offline, timeout, server down). */
  unreachable: boolean;
}

// ---------- ids ----------

export function newClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// ---------- store ----------

const STORAGE_PREFIX = 'ml-outbox:';
let storageKey = '';
let state: OutboxState = { entries: [], syncing: false, unreachable: false };
const listeners = new Set<() => void>();
const syncedListeners = new Set<(entries: OutboxEntry[]) => void>();

function setState(patch: Partial<OutboxState>, persist = true) {
  state = { ...state, ...patch };
  if (persist && storageKey) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state.entries));
    } catch {
      // Storage full/blocked: entries stay in memory for this session.
    }
  }
  listeners.forEach((l) => l());
}

/** Loads the outbox of the signed-in user (each account has its own on a shared device). */
export function bindOutbox(userId: number | string | null | undefined) {
  const key = userId != null ? STORAGE_PREFIX + userId : '';
  if (key === storageKey) return;
  storageKey = key;
  let entries: OutboxEntry[] = [];
  if (key) {
    try {
      entries = JSON.parse(localStorage.getItem(key) || '[]');
    } catch {
      entries = [];
    }
  }
  // A send that was cut off by closing the app is simply retried.
  entries = entries.map((e) => (e.status === 'syncing' ? { ...e, status: 'pending' } : e));
  setState({ entries, syncing: false, unreachable: false }, false);
  if (entries.some((e) => e.status === 'pending')) void flushOutbox();
}

function patchEntry(id: string, patch: Partial<EntryBase> & { body?: unknown }) {
  setState({ entries: state.entries.map((e) => (e.id === id ? ({ ...e, ...patch } as OutboxEntry) : e)) });
}

export function enqueue(entry: NewEntry, id = newClientId()): OutboxEntry {
  const full = { ...entry, id, createdAt: new Date().toISOString(), status: 'pending', attempts: 0 } as OutboxEntry;
  setState({ entries: [...state.entries, full] });
  void flushOutbox();
  return full;
}

export function discardEntry(id: string) {
  setState({ entries: state.entries.filter((e) => e.id !== id) });
}

/** Edits a queued entry's body before it is sent (e.g. editing a note made offline). */
export function updateEntryBody(id: string, body: Record<string, unknown>) {
  const e = state.entries.find((x) => x.id === id);
  if (!e) return;
  patchEntry(id, { body: { ...e.body, ...body }, status: e.status === 'failed' ? 'pending' : e.status, error: undefined });
}

export function retryEntry(id: string) {
  patchEntry(id, { status: 'pending', error: undefined });
  void flushOutbox();
}

export function retryAll() {
  setState({ entries: state.entries.map((e) => (e.status === 'failed' ? { ...e, status: 'pending', error: undefined } : e)) });
  void flushOutbox();
}

export const getOutboxState = () => state;

export function onOutboxSynced(cb: (entries: OutboxEntry[]) => void) {
  syncedListeners.add(cb);
  return () => syncedListeners.delete(cb);
}

// ---------- sync ----------

async function sendEntry(e: OutboxEntry) {
  const client_id = e.id;
  switch (e.kind) {
    case 'transaction':
      return api.createTransaction({ ...e.body, client_id });
    case 'saving_add':
      return api.addToGoal(e.goalId, { ...e.body, client_id });
    case 'saving_withdraw':
      return api.withdrawFromGoal(e.goalId, { ...e.body, client_id });
    case 'note': {
      const { pin, ...body } = e.body;
      const created = await api.createNote({ ...body, client_id });
      if (pin && !created.is_pinned) await api.toggleNotePin(created.id);
      return created;
    }
  }
}

/** Worth retrying later (no answer, server trouble, rate limit, session needs refreshing). */
const isTransient = (err: unknown) =>
  isNetworkError(err) || (err instanceof ApiError && (err.status >= 500 || err.status === 408 || err.status === 429 || err.status === 401));

let running: Promise<void> | null = null;

/** Sends queued entries one by one, oldest first. Safe to call any time. */
export function flushOutbox(): Promise<void> {
  if (running) return running;
  const pass = (async () => {
    const synced: OutboxEntry[] = [];
    setState({ syncing: true }, false);
    try {
      for (;;) {
        const next = state.entries.find((e) => e.status === 'pending');
        if (!next) break;
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setState({ unreachable: true }, false);
          break;
        }
        patchEntry(next.id, { status: 'syncing', attempts: next.attempts + 1 });
        try {
          await sendEntry(next);
          synced.push(next);
          setState({ entries: state.entries.filter((e) => e.id !== next.id), unreachable: false });
        } catch (err) {
          if (isTransient(err)) {
            // Keep it (and everything after it, to preserve order) for the next attempt.
            patchEntry(next.id, { status: 'pending' });
            setState({ unreachable: isNetworkError(err) || (err instanceof ApiError && err.status >= 500) }, false);
            break;
          }
          // The server refused it (e.g. not enough balance): the user decides.
          patchEntry(next.id, { status: 'failed', error: errorMessage(err) });
        }
      }
    } finally {
      setState({ syncing: false }, false);
    }
    if (synced.length) syncedListeners.forEach((l) => l(synced));
  })();
  // Cleared only after it's assigned: a pass with nothing to await finishes synchronously,
  // and clearing inside it would leave `running` stuck and block every later sync.
  running = pass;
  pass.finally(() => {
    if (running === pass) running = null;
  });
  return pass;
}

let started = false;

/** Retries when the connection comes back, the app is reopened, and every 20s while entries wait. */
export function startOutboxSync() {
  if (started || typeof window === 'undefined') return;
  started = true;
  const hasPending = () => state.entries.some((e) => e.status === 'pending');
  const flushIfPending = () => {
    if (hasPending()) void flushOutbox();
  };
  // The connection is often not usable at the exact moment "online" fires: try again shortly after.
  window.addEventListener('online', () => {
    flushIfPending();
    setTimeout(flushIfPending, 2000);
    setTimeout(flushIfPending, 6000);
  });
  // Any successful API call proves the server is reachable (covers flaky networks where "online" never changes).
  window.addEventListener(API_REACHABLE_EVENT, () => {
    if (!running) flushIfPending();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') flushIfPending();
  });
  setInterval(flushIfPending, 15000);
  bindOutbox(getStoredUser()?.id);
}

// ---------- React ----------

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useOutbox(): OutboxState {
  return useSyncExternalStore(subscribe, getOutboxState, getOutboxState);
}

const onlineSubscribe = (l: () => void) => {
  window.addEventListener('online', l);
  window.addEventListener('offline', l);
  return () => {
    window.removeEventListener('online', l);
    window.removeEventListener('offline', l);
  };
};

/** The browser's own online/offline flag. */
export function useOnline(): boolean {
  return useSyncExternalStore(onlineSubscribe, () => navigator.onLine, () => true);
}

// ---------- effects of queued entries on the numbers shown ----------

export interface PendingEffects {
  upi: number;
  cash: number;
  income: number;
  expense: number;
  /** Change to each goal's saved amount. */
  goals: Record<number, number>;
  saved: number;
}

/** What the not-yet-synced entries change, so balances update instantly (in rupees, exact). */
export function pendingEffects(entries: OutboxEntry[]): PendingEffects {
  let upi = 0, cash = 0, income = 0, expense = 0, saved = 0;
  const goals: Record<number, number> = {};
  const move = (source: MoneyType | undefined, paise: number) => {
    if (source === 'UPI CASH') upi += paise;
    else cash += paise;
  };
  for (const e of entries) {
    if (e.status === 'failed') continue;
    if (e.kind === 'transaction') {
      const p = toPaise(e.body.amount);
      if (e.body.transaction_type === 'INCOME') {
        move(e.body.money_type, p);
        income += p;
      } else if (e.body.transaction_type === 'EXPENSE') {
        move(e.body.money_type, -p);
        expense += p;
      } else if (e.body.switch_direction === 'UPI_TO_HAND') {
        upi -= p;
        cash += p;
      } else {
        cash -= p;
        upi += p;
      }
    } else if (e.kind === 'saving_add') {
      const p = toPaise(e.body.amount);
      move(e.body.source, -p);
      goals[e.goalId] = (goals[e.goalId] ?? 0) + p;
      saved += p;
    } else if (e.kind === 'saving_withdraw') {
      const p = toPaise(e.body.amount);
      // Withdrawals tagged "spent on" were already spent, so they don't return to the balance.
      if (!e.body.spent_on) move(e.body.source, p);
      goals[e.goalId] = (goals[e.goalId] ?? 0) - p;
      saved -= p;
    }
  }
  const goalsRupees: Record<number, number> = {};
  for (const [k, v] of Object.entries(goals)) goalsRupees[Number(k)] = fromPaise(v);
  return {
    upi: fromPaise(upi),
    cash: fromPaise(cash),
    income: fromPaise(income),
    expense: fromPaise(expense),
    goals: goalsRupees,
    saved: fromPaise(saved),
  };
}

/** Short human label for the sync panel. */
export function describeEntry(e: OutboxEntry): { title: string; detail: string; amount?: string | number; tone: 'income' | 'expense' | 'switch' | 'saving' | 'note' } {
  switch (e.kind) {
    case 'transaction': {
      const b = e.body;
      if (b.transaction_type === 'SWITCH')
        return { title: b.description || 'Money transfer', detail: b.switch_direction === 'UPI_TO_HAND' ? 'UPI → Cash' : 'Cash → UPI', amount: b.amount, tone: 'switch' };
      return {
        title: b.description || b.category || (b.transaction_type === 'INCOME' ? 'Income' : 'Expense'),
        detail: `${b.category ?? ''} · ${b.money_type === 'UPI CASH' ? 'UPI' : 'Cash'}`,
        amount: b.amount,
        tone: b.transaction_type === 'INCOME' ? 'income' : 'expense',
      };
    }
    case 'saving_add':
      return { title: `Add to ${e.goalTitle}`, detail: e.body.source === 'UPI CASH' ? 'From UPI' : 'From cash', amount: e.body.amount, tone: 'saving' };
    case 'saving_withdraw':
      return { title: `Withdraw from ${e.goalTitle}`, detail: e.body.spent_on ? `Spent on ${e.body.spent_on}` : 'Back to balance', amount: e.body.amount, tone: 'saving' };
    case 'note':
      return { title: e.body.title || 'Note', detail: 'Note', tone: 'note' };
  }
}
