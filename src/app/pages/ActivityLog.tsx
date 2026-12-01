import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { format, isToday, isYesterday } from 'date-fns';
import { Link } from 'react-router';
import { History, Pencil, Trash2, ArrowRight, Loader2, CreditCard, Banknote, Calendar, Inbox, RefreshCw } from 'lucide-react';
import { api, errorMessage, ActivityLogEntry, ActivityLogPage } from '../lib/api';
import { useData } from '../context/DataContext';
import { formatINR } from '../lib/money';

type Filter = 'all' | 'EDIT' | 'DELETE';

const FIELD_LABELS: Record<string, string> = {
  transaction_type: 'Type',
  money_type: 'Method',
  switch_direction: 'Transfer',
  amount: 'Amount',
  category: 'Category',
  description: 'Description',
  date: 'Date',
};

const TYPE_LABELS: Record<string, string> = { INCOME: 'Income', EXPENSE: 'Expense', SWITCH: 'Transfer', SAVING: 'Savings' };
const METHOD_LABELS: Record<string, string> = { 'UPI CASH': 'UPI', 'HAND CASH': 'Cash' };
const DIRECTION_LABELS: Record<string, string> = { UPI_TO_HAND: 'UPI → Cash', HAND_TO_UPI: 'Cash → UPI' };

/** Shows a stored value the way the rest of the app does (exact ₹, readable labels and dates). */
function displayValue(field: string, raw: string): string {
  const v = raw.trim();
  if (!v || v === '—' || v === 'None') return '—';
  if (field === 'amount') return formatINR(v);
  if (field === 'transaction_type') return TYPE_LABELS[v] ?? v;
  if (field === 'money_type') return METHOD_LABELS[v] ?? v;
  if (field === 'switch_direction') return DIRECTION_LABELS[v] ?? v;
  if (field === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return format(new Date(`${v}T00:00:00`), 'd MMM yyyy');
  return v;
}

/** "amount: 100.00 → 150.00; category: Food → Snacks" → rows. */
function parseChanges(changes: string): { field: string; from: string; to: string }[] {
  if (!changes) return [];
  return changes
    .split('; ')
    .map((part) => {
      const idx = part.indexOf(': ');
      if (idx < 0) return null;
      const field = part.slice(0, idx);
      const [from, to] = part.slice(idx + 2).split(' → ');
      if (to === undefined) return null;
      return { field, from: displayValue(field, from), to: displayValue(field, to) };
    })
    .filter((x): x is { field: string; from: string; to: string } => !!x);
}

function dayLabel(d: Date) {
  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEEE, d MMM yyyy');
}

export function ActivityLog() {
  const { dataVersion } = useData();
  const [filter, setFilter] = useState<Filter>('all');
  const [entries, setEntries] = useState<ActivityLogEntry[]>([]);
  const [meta, setMeta] = useState<Pick<ActivityLogPage, 'page' | 'has_next' | 'total_count' | 'counts'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (page: number, reset: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getActivityLog({ page, page_size: 30, action: filter === 'all' ? undefined : filter });
      setEntries((prev) => (reset ? res.results : [...prev, ...res.results]));
      setMeta({ page: res.page, has_next: res.has_next, total_count: res.total_count, counts: res.counts });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, dataVersion]);

  const groups = useMemo(() => {
    const out: { label: string; items: ActivityLogEntry[] }[] = [];
    for (const e of entries) {
      const label = dayLabel(new Date(e.timestamp));
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(e);
      else out.push({ label, items: [e] });
    }
    return out;
  }, [entries]);

  const counts = meta?.counts;
  const chips: { key: Filter; label: string; count?: number; icon: typeof History }[] = [
    { key: 'all', label: 'All', count: counts?.all, icon: History },
    { key: 'EDIT', label: 'Edited', count: counts?.edit, icon: Pencil },
    { key: 'DELETE', label: 'Deleted', count: counts?.delete, icon: Trash2 },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Activity Log
          </h1>
          <p className="text-sm text-gray-600 mt-0.5">Every edit and delete of your transactions, newest first.</p>
        </div>
        <button
          type="button"
          onClick={() => load(1, true)}
          className="shrink-0 h-9 w-9 inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white/70 text-gray-600 hover:bg-white"
          aria-label="Refresh"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Filter chips */}
      <div className="flex items-center gap-2 overflow-x-auto -mx-1 px-1 pb-0.5">
        {chips.map((c) => {
          const active = filter === c.key;
          const Icon = c.icon;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => setFilter(c.key)}
              className={`shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-sm font-semibold border transition-colors ${
                active
                  ? c.key === 'DELETE'
                    ? 'bg-red-600 border-red-600 text-white'
                    : c.key === 'EDIT'
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-gradient-to-r from-blue-600 to-purple-600 border-transparent text-white'
                  : 'bg-white/80 border-gray-200 text-gray-700 hover:bg-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {c.label}
              {c.count != null && (
                <span className={`min-w-5 px-1.5 rounded-full text-[11px] ${active ? 'bg-white/25' : 'bg-gray-100 text-gray-600'}`}>{c.count}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* List */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden">
        {error && entries.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-red-600">{error}</p>
        ) : entries.length === 0 ? (
          <div className="px-6 py-14 flex flex-col items-center text-center text-gray-400">
            {loading ? (
              <Loader2 className="w-7 h-7 animate-spin" />
            ) : (
              <>
                <Inbox className="w-12 h-12" />
                <p className="mt-2 font-medium text-gray-600">
                  {filter === 'all' ? 'No activity yet' : filter === 'EDIT' ? 'No edits yet' : 'No deletes yet'}
                </p>
                <p className="mt-1 text-sm">
                  When you edit or delete a transaction it shows up here.{' '}
                  <Link to="/" className="text-purple-600 font-medium hover:underline">
                    Go to transactions
                  </Link>
                </p>
              </>
            )}
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.label}>
              <h2 className="sticky top-0 z-[1] px-4 sm:px-6 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500 bg-gray-50/95 backdrop-blur-sm border-b border-gray-100">
                {g.label}
              </h2>
              <ul className="divide-y divide-gray-100">
                {g.items.map((e, i) => (
                  <LogRow key={e.id} entry={e} index={i} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      {meta?.has_next && (
        <button
          type="button"
          onClick={() => load(meta.page + 1, false)}
          disabled={loading}
          className="w-full py-3 rounded-xl border border-gray-200 bg-white/80 text-sm font-semibold text-gray-700 hover:bg-white inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />} Load more
        </button>
      )}
      {meta && entries.length > 0 && !meta.has_next && (
        <p className="text-center text-xs text-gray-400">
          Showing all {meta.total_count} {meta.total_count === 1 ? 'entry' : 'entries'}
        </p>
      )}
    </div>
  );
}

function LogRow({ entry: e, index }: { entry: ActivityLogEntry; index: number }) {
  const isEdit = e.action === 'EDIT';
  const changes = parseChanges(e.changes);
  const MethodIcon = e.money_type === 'UPI CASH' ? CreditCard : Banknote;
  const type = TYPE_LABELS[e.transaction_type] ?? e.transaction_type;
  const amountTone =
    e.transaction_type === 'INCOME' ? 'text-green-600' : e.transaction_type === 'EXPENSE' ? 'text-red-600' : 'text-blue-600';

  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.03 }}
      className={`px-4 sm:px-6 py-3.5 border-l-4 ${isEdit ? 'border-l-blue-400' : 'border-l-red-400'}`}
    >
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-xl shrink-0 ${isEdit ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'}`}>
          {isEdit ? <Pencil className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-gray-900 min-w-0">
              <span className={isEdit ? 'text-blue-700' : 'text-red-700'}>{isEdit ? 'Edited' : 'Deleted'}</span>{' '}
              <span className="font-medium text-gray-700">{e.description || e.category || type}</span>
            </p>
            <span className={`shrink-0 text-sm font-bold whitespace-nowrap ${isEdit ? amountTone : 'text-gray-400 line-through decoration-red-400'}`}>
              {formatINR(e.amount)}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-x-2 gap-y-1 flex-wrap text-xs text-gray-500">
            <span>{format(new Date(e.timestamp), 'h:mm a')}</span>
            <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">{type}</span>
            {e.category && e.category !== e.description && <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">{e.category}</span>}
            {e.money_type && (
              <span className="inline-flex items-center gap-1">
                <MethodIcon className="w-3.5 h-3.5" /> {METHOD_LABELS[e.money_type] ?? e.money_type}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> {format(new Date(`${e.date}T00:00:00`), 'd MMM yyyy')}
            </span>
          </div>

          {isEdit && changes.length > 0 && (
            <div className="mt-2.5 rounded-xl bg-blue-50/60 border border-blue-100 divide-y divide-blue-100/70">
              {changes.map((c) => (
                <div key={c.field} className="px-3 py-1.5 flex items-center gap-2 text-xs">
                  <span className="w-20 shrink-0 font-semibold text-blue-800">{FIELD_LABELS[c.field] ?? c.field}</span>
                  <span className="min-w-0 truncate text-gray-500 line-through">{c.from}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 text-blue-500" />
                  <span className="min-w-0 truncate font-semibold text-gray-900">{c.to}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.li>
  );
}
