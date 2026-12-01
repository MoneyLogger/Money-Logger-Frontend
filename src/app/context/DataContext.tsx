import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import {
  api,
  toNum,
  todayISO,
  isNetworkError,
  ApiGoal,
  ApiNote,
  ApiNotePriority,
  ApiSavingsStats,
  MoneyType,
  TxInput,
} from '../lib/api';
import {
  bindOutbox,
  discardEntry,
  enqueue,
  newClientId,
  NewEntry,
  NoteBody,
  OutboxEntry,
  OutboxStatus,
  onOutboxSynced,
  pendingEffects,
  PendingEffects,
  startOutboxSync,
  updateEntryBody,
  useOutbox,
} from '../lib/outbox';
import { addMoney, formatINR, toPaise } from '../lib/money';

export type TransactionType = 'income' | 'expense' | 'switch';
export type PaymentMethod = 'upi' | 'cash';

export const toMoneyType = (m: PaymentMethod): MoneyType => (m === 'upi' ? 'UPI CASH' : 'HAND CASH');
export const fromMoneyType = (m: MoneyType | string | null | undefined): PaymentMethod => (m === 'UPI CASH' ? 'upi' : 'cash');

export type NoteCategory = 'important' | 'goals' | 'reminder' | 'ideas' | 'archived';
export type NotePriority = 'low' | 'medium' | 'high';
export type NoteColor = 'yellow' | 'pink' | 'blue' | 'green' | 'purple' | 'red';

export interface Note {
  id: string;
  title: string;
  content: string;
  color: NoteColor;
  category: NoteCategory;
  priority: NotePriority;
  isPinned: boolean;
  reminderDate?: string;
  createdAt: string;
  rotation: number; // For realistic rotation effect
  /** Made offline and not on the server yet (id is "pending:<uuid>"). */
  pendingSync?: OutboxStatus;
  syncError?: string;
}

const PENDING_NOTE = 'pending:';
export const isPendingNoteId = (id: string) => id.startsWith(PENDING_NOTE);

export type NoteInput = Omit<Note, 'id' | 'createdAt' | 'rotation'>;

export type GoalStatus = 'active' | 'completed' | 'paused';

export interface SavingsGoal {
  id: string;
  title: string;
  emoji: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  progress: number;
  deadline: string | null;
  status: GoalStatus;
  /** Closed: view only (no add/withdraw, no editing history) until reopened. */
  isClosed: boolean;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsStats {
  totalSaved: number;
  monthlySavings: number;
  totalAdded: number;
  totalWithdrawn: number;
  level: number;
  xp: number;
  savingHealthScore: number;
  activeGoals: number;
  completedGoals: number;
  closedGoals: number;
  totalGoals: number;
}

export interface Balances {
  upi: number;
  cash: number;
  spendable: number;
}

const EMPTY_STATS: SavingsStats = {
  totalSaved: 0,
  monthlySavings: 0,
  totalAdded: 0,
  totalWithdrawn: 0,
  level: 1,
  xp: 0,
  savingHealthScore: 0,
  activeGoals: 0,
  completedGoals: 0,
  closedGoals: 0,
  totalGoals: 0,
};

// ---------- API <-> UI mapping ----------

const priorityFromApi: Record<ApiNotePriority, NotePriority> = { high: 'high', med: 'medium', low: 'low' };
const priorityToApi: Record<NotePriority, ApiNotePriority> = { high: 'high', medium: 'med', low: 'low' };

function mapNote(n: ApiNote): Note {
  return {
    id: String(n.id),
    title: n.title,
    content: n.content,
    color: n.color,
    category: n.category,
    priority: priorityFromApi[n.priority] ?? 'medium',
    isPinned: n.is_pinned,
    reminderDate: n.date || undefined,
    createdAt: n.created_at,
    rotation: ((n.id * 37) % 7) - 3,
  };
}

function noteToApi(n: Partial<NoteInput>): Partial<ApiNote> {
  const body: Partial<ApiNote> = {};
  if (n.title !== undefined) body.title = n.title;
  if (n.content !== undefined) body.content = n.content;
  if (n.color !== undefined) body.color = n.color;
  if (n.category !== undefined) body.category = n.category;
  if (n.priority !== undefined) body.priority = priorityToApi[n.priority];
  if (n.isPinned !== undefined) body.is_pinned = n.isPinned;
  if ('reminderDate' in n) body.date = n.reminderDate || todayISO();
  return body;
}

function pendingNote(e: OutboxEntry & { kind: 'note' }): Note {
  const b = e.body;
  return {
    id: PENDING_NOTE + e.id,
    title: b.title,
    content: b.content ?? '',
    color: (b.color ?? 'yellow') as NoteColor,
    category: (b.category ?? 'ideas') as NoteCategory,
    priority: priorityFromApi[(b.priority ?? 'med') as ApiNotePriority] ?? 'medium',
    isPinned: !!b.pin,
    reminderDate: b.date || undefined,
    createdAt: e.createdAt,
    rotation: 0,
    pendingSync: e.status,
    syncError: e.error,
  };
}

/** Result of a write: sent now, or saved on this device to sync later. */
export interface WriteResult {
  queued: boolean;
  message: string;
}

const QUEUED_MESSAGE = "You're offline, so this is saved on this device. It will sync automatically.";

function mapGoal(g: ApiGoal): SavingsGoal {
  return {
    id: String(g.id),
    title: g.title,
    emoji: g.icon || '💰',
    description: g.description || '',
    targetAmount: toNum(g.target_amount),
    currentAmount: toNum(g.current_amount),
    progress: g.progress,
    deadline: g.deadline,
    status: g.status.toLowerCase() as GoalStatus,
    isClosed: !!g.is_closed,
    closedAt: g.closed_at ?? null,
    createdAt: g.created_at,
    updatedAt: g.updated_at,
  };
}

function mapSavingsStats(s: ApiSavingsStats): SavingsStats {
  return {
    totalSaved: s.total_saved,
    monthlySavings: s.monthly_savings,
    totalAdded: s.total_added,
    totalWithdrawn: s.total_withdrawn,
    level: s.level,
    xp: s.xp,
    savingHealthScore: s.saving_health_score,
    activeGoals: s.active_goals,
    completedGoals: s.completed_goals,
    closedGoals: s.closed_goals ?? 0,
    totalGoals: s.total_goals,
  };
}

// ---------- Context ----------

interface DataContextType {
  loading: boolean;
  /** Bumped after every write so pages that fetch their own data can reload. */
  dataVersion: number;
  balances: Balances;
  whatIf: boolean;
  notes: Note[];
  savingsGoals: SavingsGoal[];
  savingsStats: SavingsStats;
  /** Entries saved on this device that haven't reached the server yet. */
  pendingEntries: OutboxEntry[];
  /** How those entries change the totals (already included in balances/goals). */
  pendingTotals: PendingEffects;

  refreshAll: () => Promise<void>;
  refreshBalances: () => Promise<void>;
  refreshNotes: () => Promise<void>;
  refreshSavings: () => Promise<void>;

  addTransaction: (tx: TxInput) => Promise<{ whatif: boolean; queued: boolean }>;
  setWhatIf: (enabled: boolean) => Promise<void>;
  markChanged: () => void;

  addNote: (note: NoteInput) => Promise<WriteResult>;
  updateNote: (id: string, note: Partial<NoteInput>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  toggleNotePin: (id: string) => Promise<boolean>;
  toggleNoteArchive: (id: string) => Promise<boolean>;

  addSavingsGoal: (goal: { title: string; emoji: string; targetAmount: number; deadline?: string; description?: string }) => Promise<void>;
  updateSavingsGoal: (id: string, patch: Partial<{ title: string; emoji: string; targetAmount: number; deadline: string; description: string; status: GoalStatus }>) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  /** Close (view only) or reopen a goal. Needs the server, so it is not queued offline. */
  closeSavingsGoal: (id: string) => Promise<string>;
  reopenSavingsGoal: (id: string) => Promise<string>;
  addToSavings: (tx: { goalId: string; amount: number | string; source: PaymentMethod; note?: string; date?: string }) => Promise<WriteResult>;
  withdrawFromSavings: (tx: { goalId: string; amount: number | string; source: PaymentMethod; spentOn?: string; note?: string; date?: string }) => Promise<WriteResult>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [serverBalances, setBalances] = useState<Balances>({ upi: 0, cash: 0, spendable: 0 });
  const [whatIf, setWhatIfState] = useState(false);
  const [serverNotes, setNotes] = useState<Note[]>([]);
  const [serverGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [serverStats, setSavingsStats] = useState<SavingsStats>(EMPTY_STATS);
  const outbox = useOutbox();

  const markChanged = useCallback(() => setDataVersion((v) => v + 1), []);

  useEffect(() => {
    startOutboxSync();
  }, []);

  // Each account has its own queue on a shared device.
  useEffect(() => {
    bindOutbox(isAuthenticated ? user?.id : null);
  }, [isAuthenticated, user?.id]);

  // ----- Server numbers + entries still waiting to sync = what the user sees -----

  const pendingTotals = useMemo(() => pendingEffects(outbox.entries), [outbox.entries]);

  const balances = useMemo<Balances>(() => {
    const upi = addMoney(serverBalances.upi, pendingTotals.upi);
    const cash = addMoney(serverBalances.cash, pendingTotals.cash);
    return { upi, cash, spendable: addMoney(upi, cash) };
  }, [serverBalances, pendingTotals]);

  const savingsGoals = useMemo(
    () =>
      serverGoals.map((g) => {
        const delta = pendingTotals.goals[Number(g.id)];
        if (!delta) return g;
        const currentAmount = addMoney(g.currentAmount, delta);
        const progress = g.targetAmount > 0 ? Math.min(100, (currentAmount / g.targetAmount) * 100) : g.progress;
        return { ...g, currentAmount, progress };
      }),
    [serverGoals, pendingTotals],
  );

  const savingsStats = useMemo(
    () => (pendingTotals.saved ? { ...serverStats, totalSaved: addMoney(serverStats.totalSaved, pendingTotals.saved) } : serverStats),
    [serverStats, pendingTotals],
  );

  const notes = useMemo(() => {
    const queued = outbox.entries.filter((e): e is OutboxEntry & { kind: 'note' } => e.kind === 'note').map(pendingNote);
    return queued.length ? [...queued.reverse(), ...serverNotes] : serverNotes;
  }, [outbox.entries, serverNotes]);

  const refreshBalances = useCallback(async () => {
    const b = await api.getBalances();
    setBalances({ upi: b.upi_balance, cash: b.hand_balance, spendable: b.upi_balance + b.hand_balance });
    setWhatIfState(b.whatif);
  }, []);

  const refreshNotes = useCallback(async () => {
    const data = await api.getNotes({ page_size: 100 });
    setNotes(data.results.map(mapNote));
  }, []);

  const refreshSavings = useCallback(async () => {
    const [goals, stats] = await Promise.all([api.getGoals(), api.getSavingsStats()]);
    setSavingsGoals(goals.map(mapGoal));
    setSavingsStats(mapSavingsStats(stats));
  }, []);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([refreshBalances(), refreshNotes(), refreshSavings()]);
    } finally {
      setLoading(false);
    }
  }, [refreshBalances, refreshNotes, refreshSavings]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshAll().catch(() => {});
    } else {
      setBalances({ upi: 0, cash: 0, spendable: 0 });
      setNotes([]);
      setSavingsGoals([]);
      setSavingsStats(EMPTY_STATS);
      setWhatIfState(false);
    }
  }, [isAuthenticated, refreshAll]);

  // Queued entries reached the server, or the connection came back: show fresh numbers.
  useEffect(() => {
    const reload = () => {
      if (!isAuthenticated) return;
      refreshAll().catch(() => {});
      markChanged();
    };
    const off = onOutboxSynced(reload);
    window.addEventListener('online', reload);
    return () => {
      off();
      window.removeEventListener('online', reload);
    };
  }, [isAuthenticated, refreshAll, markChanged]);

  // ----- Offline-aware writes -----

  /**
   * Sends a new entry now; if the server can't be reached (offline / too slow),
   * saves it on this device instead. The same client_id is used for both, so a
   * first attempt that did reach the server is not saved twice when replayed.
   */
  const sendOrQueue = async <T,>(entry: NewEntry, send: (clientId: string) => Promise<T>): Promise<{ queued: true } | { queued: false; result: T }> => {
    const clientId = newClientId();
    if (navigator.onLine) {
      try {
        return { queued: false, result: await send(clientId) };
      } catch (err) {
        if (!isNetworkError(err)) throw err;
      }
    }
    enqueue(entry, clientId);
    return { queued: true };
  };

  /** Offline we can't ask the server, so check the balance the user can see (same rule as the backend). */
  const ensureFunds = (source: MoneyType, amount: number | string) => {
    const available = source === 'UPI CASH' ? balances.upi : balances.cash;
    if (toPaise(amount) > toPaise(available)) {
      throw new Error(`Insufficient ${source === 'UPI CASH' ? 'UPI' : 'Hand Cash'} balance. Available: ${formatINR(available)}`);
    }
  };

  // ----- Transactions -----

  const addTransaction = async (tx: TxInput) => {
    const offline = !navigator.onLine;
    if (offline && !whatIf) {
      if (tx.transaction_type === 'EXPENSE') ensureFunds(tx.money_type ?? 'HAND CASH', tx.amount);
      if (tx.transaction_type === 'SWITCH') ensureFunds(tx.switch_direction === 'UPI_TO_HAND' ? 'UPI CASH' : 'HAND CASH', tx.amount);
    }
    const res = await sendOrQueue({ kind: 'transaction', body: tx }, (client_id) => api.createTransaction({ ...tx, client_id }));
    if (res.queued) return { whatif: whatIf, queued: true };
    await refreshBalances().catch(() => {});
    markChanged();
    return { whatif: !!res.result?.whatif, queued: false };
  };

  const setWhatIf = async (enabled: boolean) => {
    const res = await api.setWhatIf(enabled);
    setWhatIfState(res.whatif);
    await Promise.all([refreshBalances(), refreshSavings()]);
    markChanged();
  };

  // ----- Notes -----

  const addNote = async (note: NoteInput): Promise<WriteResult> => {
    const body: NoteBody = { ...noteToApi(note), title: note.title, date: note.reminderDate || todayISO(), pin: note.isPinned };
    const res = await sendOrQueue({ kind: 'note', body }, async (client_id) => {
      const { pin, ...rest } = body;
      const created = await api.createNote({ ...rest, client_id });
      if (pin && !created.is_pinned) await api.toggleNotePin(created.id);
      return created;
    });
    if (res.queued) return { queued: true, message: QUEUED_MESSAGE };
    await refreshNotes().catch(() => {});
    return { queued: false, message: 'Note created' };
  };

  // Notes made offline live in the outbox until synced: edit them there.
  const pendingId = (id: string) => id.slice(PENDING_NOTE.length);
  const pendingNoteOf = (id: string) => notes.find((n) => n.id === id);

  const updateNote = async (id: string, note: Partial<NoteInput>) => {
    if (isPendingNoteId(id)) {
      const { is_pinned, ...body } = noteToApi(note);
      updateEntryBody(pendingId(id), { ...body, ...(note.isPinned !== undefined ? { pin: note.isPinned } : {}) });
      return;
    }
    await api.updateNote(Number(id), noteToApi(note));
    await refreshNotes();
  };

  const deleteNote = async (id: string) => {
    if (isPendingNoteId(id)) return discardEntry(pendingId(id));
    await api.deleteNote(Number(id));
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const toggleNotePin = async (id: string) => {
    if (isPendingNoteId(id)) {
      const pinned = !pendingNoteOf(id)?.isPinned;
      updateEntryBody(pendingId(id), { pin: pinned });
      return pinned;
    }
    const res = await api.toggleNotePin(Number(id));
    await refreshNotes();
    return res.is_pinned;
  };

  const toggleNoteArchive = async (id: string) => {
    if (isPendingNoteId(id)) {
      const archived = pendingNoteOf(id)?.category !== 'archived';
      updateEntryBody(pendingId(id), { category: archived ? 'archived' : 'ideas' });
      return archived;
    }
    const res = await api.toggleNoteArchive(Number(id));
    await refreshNotes();
    return res.is_archived;
  };

  // ----- Savings -----

  const addSavingsGoal: DataContextType['addSavingsGoal'] = async (goal) => {
    await api.createGoal({
      title: goal.title,
      icon: goal.emoji,
      target_amount: goal.targetAmount,
      deadline: goal.deadline || undefined,
      description: goal.description || undefined,
    });
    await refreshSavings();
  };

  const updateSavingsGoal: DataContextType['updateSavingsGoal'] = async (id, patch) => {
    await api.updateGoal(Number(id), {
      title: patch.title,
      icon: patch.emoji,
      target_amount: patch.targetAmount,
      deadline: patch.deadline,
      description: patch.description,
      status: patch.status ? (patch.status.toUpperCase() as ApiGoal['status']) : undefined,
    });
    await refreshSavings();
  };

  const deleteSavingsGoal = async (id: string) => {
    await api.deleteGoal(Number(id));
    await Promise.all([refreshSavings(), refreshBalances()]);
    markChanged();
  };

  const setGoalClosed = async (id: string, close: boolean) => {
    const res = close ? await api.closeGoal(Number(id)) : await api.reopenGoal(Number(id));
    const updated = mapGoal(res.goal);
    setSavingsGoals((prev) => prev.map((g) => (g.id === id ? updated : g)));
    refreshSavings().catch(() => {});
    markChanged();
    return res.message;
  };
  const closeSavingsGoal = (id: string) => setGoalClosed(id, true);
  const reopenSavingsGoal = (id: string) => setGoalClosed(id, false);

  /** Mirrors the server rule so an offline entry for a closed goal is refused right away. */
  const ensureGoalOpen = (id: string) => {
    if (savingsGoals.find((g) => g.id === id)?.isClosed) {
      throw new Error('This savings goal is closed. Reopen it to make changes.');
    }
  };

  const goalTitle = (id: string) => savingsGoals.find((g) => g.id === id)?.title ?? 'goal';

  const addToSavings: DataContextType['addToSavings'] = async (tx) => {
    const source = toMoneyType(tx.source);
    const body = { amount: String(tx.amount), source, note: tx.note, date: tx.date };
    ensureGoalOpen(tx.goalId);
    if (!navigator.onLine) ensureFunds(source, tx.amount);
    const res = await sendOrQueue(
      { kind: 'saving_add', goalId: Number(tx.goalId), goalTitle: goalTitle(tx.goalId), body },
      (client_id) => api.addToGoal(Number(tx.goalId), { ...body, client_id }),
    );
    if (res.queued) return { queued: true, message: QUEUED_MESSAGE };
    await Promise.all([refreshSavings(), refreshBalances()]).catch(() => {});
    markChanged();
    return { queued: false, message: res.result.message };
  };

  const withdrawFromSavings: DataContextType['withdrawFromSavings'] = async (tx) => {
    const source = toMoneyType(tx.source);
    const body = { amount: String(tx.amount), source, spent_on: tx.spentOn, note: tx.note, date: tx.date };
    ensureGoalOpen(tx.goalId);
    if (!navigator.onLine) {
      const goal = savingsGoals.find((g) => g.id === tx.goalId);
      if (goal && toPaise(tx.amount) > toPaise(goal.currentAmount)) {
        throw new Error(`Insufficient saved amount. Available: ${formatINR(goal.currentAmount)}`);
      }
    }
    const res = await sendOrQueue(
      { kind: 'saving_withdraw', goalId: Number(tx.goalId), goalTitle: goalTitle(tx.goalId), body },
      (client_id) => api.withdrawFromGoal(Number(tx.goalId), { ...body, client_id }),
    );
    if (res.queued) return { queued: true, message: QUEUED_MESSAGE };
    await Promise.all([refreshSavings(), refreshBalances()]).catch(() => {});
    markChanged();
    return { queued: false, message: res.result.message };
  };

  return (
    <DataContext.Provider
      value={{
        loading,
        dataVersion,
        balances,
        whatIf,
        notes,
        savingsGoals,
        savingsStats,
        pendingEntries: outbox.entries,
        pendingTotals,
        refreshAll,
        refreshBalances,
        refreshNotes,
        refreshSavings,
        addTransaction,
        setWhatIf,
        markChanged,
        addNote,
        updateNote,
        deleteNote,
        toggleNotePin,
        toggleNoteArchive,
        addSavingsGoal,
        updateSavingsGoal,
        deleteSavingsGoal,
        closeSavingsGoal,
        reopenSavingsGoal,
        addToSavings,
        withdrawFromSavings,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within DataProvider');
  }
  return context;
}
