import { ReactNode, useState } from 'react';
import { useData } from '../context/DataContext';
import { Target, Plus, AlertTriangle, Pencil, Check, X, Trash2, ChevronLeft, ChevronRight, CircleCheck, Flame, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { api, errorMessage, BudgetRow } from '../lib/api';
import { useApi } from '../lib/useApi';
import { CategoryDropdown, CUSTOM_CATEGORY } from '../components/CategoryDropdown';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';
import { formatINR } from '../lib/money';

const inr = (n: number) => formatINR(n);

type Level = 'ok' | 'near' | 'over';

/** Same rule as the backend: over at 100%, near once the budget's own alert threshold is reached. */
const levelOf = (pct: number, threshold: number): Level => (pct >= 100 ? 'over' : pct >= threshold ? 'near' : 'ok');

const levelStyle: Record<Level, { label: string; chip: string; bar: string; text: string; ring: string }> = {
  ok: { label: 'On track', chip: 'bg-emerald-50 text-emerald-700', bar: 'from-emerald-400 to-teal-500', text: 'text-emerald-600', ring: '#10b981' },
  near: { label: 'Near limit', chip: 'bg-amber-50 text-amber-700', bar: 'from-amber-400 to-orange-500', text: 'text-amber-600', ring: '#f59e0b' },
  over: { label: 'Over budget', chip: 'bg-red-50 text-red-700', bar: 'from-red-500 to-pink-500', text: 'text-red-600', ring: '#ef4444' },
};

function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-2xl bg-white/90 border border-gray-200/70 shadow-sm ${className}`}>{children}</div>;
}

function Ring({ pct, color }: { pct: number; color: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const shown = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative w-32 h-32 shrink-0">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (shown / 100) * c }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold leading-none" style={{ color }}>
          {Math.round(pct)}%
        </span>
        <span className="text-[11px] text-gray-500 mt-1">used</span>
      </div>
    </div>
  );
}

const thresholdPresets = [50, 70, 80, 90];

function NewBudgetDialog({
  open,
  onOpenChange,
  monthLabel,
  categories,
  existing,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  monthLabel: string;
  categories: string[];
  existing: string[];
  onCreate: (body: { category: string; amount: number; alert_threshold: number }) => Promise<void>;
}) {
  const [category, setCategory] = useState('');
  const [custom, setCustom] = useState('');
  const [amount, setAmount] = useState('');
  const [threshold, setThreshold] = useState(80);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setCategory('');
    setCustom('');
    setAmount('');
    setThreshold(80);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = (category === CUSTOM_CATEGORY ? custom : category).trim();
    const amt = parseFloat(amount);
    if (!name) return toast.error('Choose a category');
    if (!(amt > 0)) return toast.error('Enter a budget amount greater than 0');
    setSaving(true);
    try {
      await onCreate({ category: name, amount: amt, alert_threshold: threshold });
      reset();
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };

  const field = 'w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-400';
  const available = categories.filter((c) => !existing.includes(c));

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="bg-white sm:max-w-md">
        <DialogTitle className="text-lg font-bold text-gray-900">New budget</DialogTitle>
        <DialogDescription className="text-sm text-gray-500 -mt-2">Set a spending limit for {monthLabel}.</DialogDescription>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <span id="new-budget-cat" className="block text-xs font-medium text-gray-600 mb-1.5">Category</span>
            <CategoryDropdown
              value={category}
              onChange={setCategory}
              options={available}
              allowCustom
              labelId="new-budget-cat"
              triggerClassName={field}
            />
            {category === CUSTOM_CATEGORY && (
              <input value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={50} placeholder="Category name" className={`${field} mt-2`} autoFocus />
            )}
          </div>
          <div>
            <label htmlFor="new-budget-amt" className="block text-xs font-medium text-gray-600 mb-1.5">Monthly limit (₹)</label>
            <input
              id="new-budget-amt"
              type="number"
              inputMode="decimal"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 5000"
              className={`${field} font-semibold`}
            />
          </div>
          <div>
            <span className="block text-xs font-medium text-gray-600 mb-1.5">Warn me when I've used</span>
            <div className="grid grid-cols-4 gap-2">
              {thresholdPresets.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setThreshold(t)}
                  className={`py-2 rounded-xl border text-sm font-medium transition-colors ${
                    threshold === t ? 'border-purple-500 bg-purple-50 text-purple-700 ring-1 ring-purple-500' : 'border-gray-200 text-gray-600 hover:border-purple-300'
                  }`}
                >
                  {t}%
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={() => onOpenChange(false)} className="flex-1 py-2.5 rounded-xl border border-gray-200 font-semibold text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[2] inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Create budget
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BudgetCard({
  b,
  index,
  onSave,
  onDelete,
}: {
  b: BudgetRow;
  index: number;
  onSave: (id: number, amount: number) => Promise<boolean>;
  onDelete: (b: BudgetRow) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(b.amount));
  const [saving, setSaving] = useState(false);
  const pct = b.amount > 0 ? (b.spent / b.amount) * 100 : 0;
  const level = levelOf(pct, b.alert_threshold);
  const st = levelStyle[level];
  const remaining = b.amount - b.spent;

  const save = async () => {
    const amt = parseFloat(value);
    if (!(amt > 0)) return toast.error('Enter a limit greater than 0');
    setSaving(true);
    const ok = await onSave(b.id, amt);
    setSaving(false);
    if (ok) setEditing(false);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
      <Card className="h-full p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 truncate">{b.category}</h3>
            <span className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${st.chip}`}>
              {level === 'ok' ? <CircleCheck className="w-3 h-3" /> : level === 'near' ? <Flame className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
              {st.label}
            </span>
          </div>
          {!editing && (
            <div className="flex -mr-1.5 -mt-1 shrink-0">
              <button
                onClick={() => {
                  setValue(String(b.amount));
                  setEditing(true);
                }}
                className="p-2 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-purple-50"
                aria-label={`Edit ${b.category} limit`}
                title="Edit limit"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDelete(b)}
                className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                aria-label={`Delete ${b.category} budget`}
                title="Delete budget"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-baseline gap-1.5 flex-wrap">
          <span className={`text-xl font-bold ${st.text}`}>{inr(b.spent)}</span>
          {editing ? (
            <span className="inline-flex items-center gap-1 text-sm text-gray-500">
              of ₹
              <input
                type="number"
                inputMode="decimal"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') save();
                  if (e.key === 'Escape') setEditing(false);
                }}
                className="w-24 px-2 py-1 border border-purple-300 rounded-lg text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                autoFocus
              />
              <button onClick={save} disabled={saving} className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50" aria-label="Save limit">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              </button>
              <button onClick={() => setEditing(false)} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100" aria-label="Cancel">
                <X className="w-4 h-4" />
              </button>
            </span>
          ) : (
            <span className="text-sm text-gray-500">of {inr(b.amount)}</span>
          )}
        </div>

        {/* Progress with a tick at the alert threshold */}
        <div className="relative mt-3 h-2 rounded-full bg-gray-100">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, pct)}%` }}
            transition={{ duration: 0.7, delay: 0.1 + index * 0.04 }}
            className={`h-full rounded-full bg-gradient-to-r ${st.bar}`}
          />
          {b.alert_threshold > 0 && b.alert_threshold < 100 && (
            <span
              className="absolute -top-1 h-4 w-0.5 rounded-full bg-gray-400/70"
              style={{ left: `${b.alert_threshold}%` }}
              title={`Alert at ${b.alert_threshold}%`}
            />
          )}
        </div>

        <div className="mt-2 flex items-center justify-between text-xs">
          <span className={remaining >= 0 ? 'text-gray-600' : 'text-red-600 font-semibold'}>
            {remaining >= 0 ? `${inr(remaining)} left` : `${inr(-remaining)} over`}
          </span>
          <span className="text-gray-400">{Math.round(pct)}% · alert {b.alert_threshold}%</span>
        </div>
      </Card>
    </motion.div>
  );
}

export function Budget() {
  const { dataVersion } = useData();
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [adding, setAdding] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<BudgetRow | null>(null);

  const { data, error, loading, reload } = useApi(() => api.getBudgets(period.month, period.year), [period.month, period.year, dataVersion]);
  const { data: categoryData } = useApi(() => api.getCategories(), []);

  const rows = [...(data?.budget_data ?? [])].sort((a, b) => b.spent / (b.amount || 1) - a.spent / (a.amount || 1));
  const totalBudget = data?.total_budget ?? 0;
  const totalSpent = data?.total_spent ?? 0;
  const totalPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;
  const overall = levelStyle[totalPct >= 100 ? 'over' : totalPct >= 80 ? 'near' : 'ok'];
  const counts = rows.reduce(
    (acc, b) => {
      acc[levelOf(b.amount > 0 ? (b.spent / b.amount) * 100 : 0, b.alert_threshold)]++;
      return acc;
    },
    { ok: 0, near: 0, over: 0 } as Record<Level, number>,
  );

  const monthLabel = data ? `${data.month_name} ${data.selected_year}` : '';

  const create = async (body: { category: string; amount: number; alert_threshold: number }) => {
    try {
      const res = await api.createBudget({
        ...body,
        month: data?.selected_month ?? period.month,
        year: data?.selected_year ?? period.year,
        period: 'MONTHLY',
      });
      toast.success(res.message || `Budget created for ${body.category}`);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
      throw err;
    }
  };

  const saveLimit = async (id: number, amount: number) => {
    try {
      await api.updateBudget(id, { amount });
      toast.success('Budget updated');
      await reload();
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    }
  };

  const confirmDelete = async () => {
    const b = pendingDelete;
    setPendingDelete(null);
    if (!b) return;
    try {
      await api.deleteBudget(b.id);
      toast.success(`Budget for ${b.category} deleted`);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Budget</h1>
          <p className="text-sm text-gray-500 mt-0.5">Spending limits for each category</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white border border-gray-200">
            <button
              onClick={() => data && setPeriod({ month: data.prev_month, year: data.prev_year })}
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-1.5 sm:px-2 min-w-[76px] sm:min-w-[112px] text-center text-sm font-semibold text-gray-800 whitespace-nowrap">
              {data ? (
                <>
                  <span className="sm:hidden">{`${data.month_name.slice(0, 3)} ${data.selected_year}`}</span>
                  <span className="hidden sm:inline">{monthLabel}</span>
                </>
              ) : (
                '…'
              )}
            </span>
            <button
              onClick={() => data && setPeriod({ month: data.next_month, year: data.next_year })}
              className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={() => setAdding(true)}
            className="ml-auto sm:ml-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span className="sm:hidden">New</span>
            <span className="hidden sm:inline">New budget</span>
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!data && !error && <p className="py-16 text-center text-gray-500">{loading ? 'Loading budgets…' : null}</p>}

      {data && rows.length > 0 && (
        <>
          {/* Overview */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center gap-5 sm:gap-8">
              <Ring pct={totalPct} color={overall.ring} />
              <div className="flex-1 min-w-0 w-full text-center sm:text-left">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                  {inr(totalSpent)} <span className="text-gray-400 font-medium">of {inr(totalBudget)} spent</span>
                </h2>
                <div className="mt-4 grid grid-cols-3 gap-2 sm:max-w-md">
                  {(['ok', 'near', 'over'] as Level[]).map((l) => (
                    <div key={l} className={`rounded-xl px-3 py-2 ${levelStyle[l].chip}`}>
                      <p className="text-lg font-bold leading-tight">{counts[l]}</p>
                      <p className="text-[11px] font-medium whitespace-nowrap">{l === 'over' ? 'Over limit' : levelStyle[l].label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Budgets */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
            {rows.map((b, i) => (
              <BudgetCard key={b.id} b={b} index={i} onSave={saveLimit} onDelete={setPendingDelete} />
            ))}
          </div>
        </>
      )}

      {data && rows.length === 0 && (
        <Card className="py-14 px-6 flex flex-col items-center text-center">
          <div className="p-3 rounded-2xl bg-purple-50 text-purple-600 mb-3">
            <Target className="w-7 h-7" />
          </div>
          <p className="font-semibold text-gray-900">No budgets for {data.month_name}</p>
          <p className="text-sm text-gray-500 mt-1 max-w-sm">Set a limit for a category and you'll see how much is left as you spend.</p>
          <button
            onClick={() => setAdding(true)}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Create a budget
          </button>
        </Card>
      )}

      <NewBudgetDialog
        open={adding}
        onOpenChange={setAdding}
        monthLabel={monthLabel}
        categories={categoryData?.categories ?? []}
        existing={rows.map((r) => r.category)}
        onCreate={create}
      />

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the {pendingDelete?.category} budget?</AlertDialogTitle>
            <AlertDialogDescription>Your transactions stay as they are. Only the spending limit for this month is removed.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 text-white">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
