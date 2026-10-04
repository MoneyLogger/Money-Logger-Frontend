import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import {
  api,
  toNum,
  todayISO,
  ApiGoal,
  ApiNote,
  ApiNotePriority,
  ApiSavingsStats,
  MoneyType,
  TxInput,
} from '../lib/api';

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
}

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

  refreshAll: () => Promise<void>;
  refreshBalances: () => Promise<void>;
  refreshNotes: () => Promise<void>;
  refreshSavings: () => Promise<void>;

  addTransaction: (tx: TxInput) => Promise<{ whatif: boolean }>;
  setWhatIf: (enabled: boolean) => Promise<void>;
  markChanged: () => void;

  addNote: (note: NoteInput) => Promise<void>;
  updateNote: (id: string, note: Partial<NoteInput>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  toggleNotePin: (id: string) => Promise<boolean>;
  toggleNoteArchive: (id: string) => Promise<boolean>;

  addSavingsGoal: (goal: { title: string; emoji: string; targetAmount: number; deadline?: string; description?: string }) => Promise<void>;
  updateSavingsGoal: (id: string, patch: Partial<{ title: string; emoji: string; targetAmount: number; deadline: string; description: string; status: GoalStatus }>) => Promise<void>;
  deleteSavingsGoal: (id: string) => Promise<void>;
  addToSavings: (tx: { goalId: string; amount: number; source: PaymentMethod; note?: string; date?: string }) => Promise<string>;
  withdrawFromSavings: (tx: { goalId: string; amount: number; source: PaymentMethod; spentOn?: string; note?: string; date?: string }) => Promise<string>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);
  const [balances, setBalances] = useState<Balances>({ upi: 0, cash: 0, spendable: 0 });
  const [whatIf, setWhatIfState] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [savingsStats, setSavingsStats] = useState<SavingsStats>(EMPTY_STATS);

  const markChanged = useCallback(() => setDataVersion((v) => v + 1), []);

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

  // ----- Transactions -----

  const addTransaction = async (tx: TxInput) => {
    const res = await api.createTransaction(tx);
    await refreshBalances();
    markChanged();
    return { whatif: !!res?.whatif };
  };

  const setWhatIf = async (enabled: boolean) => {
    const res = await api.setWhatIf(enabled);
    setWhatIfState(res.whatif);
    await Promise.all([refreshBalances(), refreshSavings()]);
    markChanged();
  };

  // ----- Notes -----

  const addNote = async (note: NoteInput) => {
    const created = await api.createNote({ ...noteToApi(note), title: note.title, date: note.reminderDate || todayISO() });
    if (note.isPinned && !created.is_pinned) await api.toggleNotePin(created.id);
    await refreshNotes();
  };

  const updateNote = async (id: string, note: Partial<NoteInput>) => {
    await api.updateNote(Number(id), noteToApi(note));
    await refreshNotes();
  };

  const deleteNote = async (id: string) => {
    await api.deleteNote(Number(id));
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const toggleNotePin = async (id: string) => {
    const res = await api.toggleNotePin(Number(id));
    await refreshNotes();
    return res.is_pinned;
  };

  const toggleNoteArchive = async (id: string) => {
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

  const addToSavings: DataContextType['addToSavings'] = async (tx) => {
    const res = await api.addToGoal(Number(tx.goalId), {
      amount: tx.amount,
      source: toMoneyType(tx.source),
      note: tx.note,
      date: tx.date,
    });
    await Promise.all([refreshSavings(), refreshBalances()]);
    markChanged();
    return res.message;
  };

  const withdrawFromSavings: DataContextType['withdrawFromSavings'] = async (tx) => {
    const res = await api.withdrawFromGoal(Number(tx.goalId), {
      amount: tx.amount,
      source: toMoneyType(tx.source),
      spent_on: tx.spentOn,
      note: tx.note,
      date: tx.date,
    });
    await Promise.all([refreshSavings(), refreshBalances()]);
    markChanged();
    return res.message;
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
