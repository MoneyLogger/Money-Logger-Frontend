import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ArrowDownToLine, ArrowUpFromLine, CreditCard, Banknote, Trash2, Loader2, X, History, Pencil, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage } from '../lib/api';
import { SavingsGoal, useData } from '../context/DataContext';
import { useIsMobile } from './ui/use-mobile';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './ui/sheet';
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from './ui/drawer';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { addMoney, formatINR } from '../lib/money';

interface Entry {
  id: number;
  transaction_type: 'ADD' | 'WITHDRAW';
  source: 'UPI CASH' | 'HAND CASH';
  amount: string;
  note: string;
  spent_on: string;
  date: string;
}

const inr = (n: number) => formatINR(n);

const field = 'w-full px-2.5 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-400';

/** Inline editor for one savings entry (amount, date, source, note, spent on). */
function EntryEditor({ entry, onCancel, onSaved }: { entry: Entry; onCancel: () => void; onSaved: (e: Entry) => void }) {
  const isAdd = entry.transaction_type === 'ADD';
  const [amount, setAmount] = useState(String(Number(entry.amount)));
  const [date, setDate] = useState(entry.date);
  const [source, setSource] = useState(entry.source);
  const [note, setNote] = useState(entry.note ?? '');
  const [spentOn, setSpentOn] = useState(entry.spent_on ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    const amt = Number(amount);
    if (!(amt > 0)) return setError('Enter an amount greater than 0');
    const body: Record<string, unknown> = {};
    if (amt !== Number(entry.amount)) body.amount = amt;
    if (date !== entry.date) body.date = date;
    if (source !== entry.source) body.source = source;
    if (note.trim() !== (entry.note ?? '')) body.note = note.trim();
    if (!isAdd && spentOn.trim() !== (entry.spent_on ?? '')) body.spent_on = spentOn.trim();
    if (Object.keys(body).length === 0) return onCancel();
    setSaving(true);
    setError('');
    try {
      const updated = (await api.updateSavingsTransaction(entry.id, body)) as Partial<Entry> | null;
      onSaved({ ...entry, amount: String(amt), date, source, note: note.trim(), spent_on: isAdd ? entry.spent_on : spentOn.trim(), ...(updated ?? {}) });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className="px-2 py-3">
      <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-3 space-y-2.5">
        <p className="text-xs font-semibold text-purple-700">Edit {isAdd ? 'deposit' : 'withdrawal'}</p>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[11px] text-gray-500">
            Amount (₹)
            <input type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} mt-0.5 font-semibold`} />
          </label>
          <label className="text-[11px] text-gray-500">
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${field} mt-0.5`} />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(['UPI CASH', 'HAND CASH'] as const).map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSource(src)}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border text-sm font-medium ${
                source === src ? 'border-purple-400 bg-white text-purple-700 ring-1 ring-purple-400' : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              {src === 'UPI CASH' ? <CreditCard className="w-4 h-4" /> : <Banknote className="w-4 h-4" />}
              {src === 'UPI CASH' ? 'UPI' : 'Cash'}
            </button>
          ))}
        </div>
        {!isAdd && (
          <input value={spentOn} onChange={(e) => setSpentOn(e.target.value)} placeholder="Spent on (optional)" maxLength={100} className={field} />
        )}
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" maxLength={255} className={field} />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 py-2 rounded-lg border border-gray-200 bg-white text-sm font-semibold text-gray-700">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="flex-[2] inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save
          </button>
        </div>
      </div>
    </li>
  );
}

/** A goal's savings history (adds and withdrawals), newest first, with delete. */
export function GoalHistory({ goal, onClose }: { goal: SavingsGoal | null; onClose: () => void }) {
  const isMobile = useIsMobile();
  const { refreshSavings, refreshBalances, markChanged } = useData();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Entry | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  const load = async (p: number, replace: boolean) => {
    if (!goal) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getGoalTransactions(Number(goal.id), p);
      setEntries((prev) => (replace ? res.results : [...prev, ...res.results]));
      setHasMore(!!res.next);
      setTotal(res.count);
      setPage(p);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setEntries([]);
    setEditingId(null);
    if (goal) load(1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal?.id]);

  const remove = async () => {
    const e = pendingDelete;
    setPendingDelete(null);
    if (!e) return;
    try {
      await api.deleteSavingsTransaction(e.id);
      toast.success('Entry deleted. Goal total updated.');
      setEntries((prev) => prev.filter((x) => x.id !== e.id));
      setTotal((t) => Math.max(0, t - 1));
      markChanged();
      await Promise.all([refreshSavings(), refreshBalances()]).catch(() => {});
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const added = addMoney(...entries.filter((e) => e.transaction_type === 'ADD').map((e) => e.amount));
  const withdrawn = addMoney(...entries.filter((e) => e.transaction_type === 'WITHDRAW').map((e) => e.amount));
  /** Closed goal: the history can be viewed but not changed. */
  const locked = !!goal?.isClosed;

  const body = goal && (
    <div className={`flex flex-col ${isMobile ? 'max-h-[inherit]' : 'h-full'}`}>
      {isMobile ? (
        <>
          <div className="relative px-5 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
            <div className="flex items-center gap-3 pr-8">
              <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center text-2xl shrink-0">{goal.emoji}</div>
              <div className="min-w-0">
                <p className="font-bold text-lg leading-tight truncate">{goal.title}</p>
                <p className="text-xs text-white/85">
                  {inr(goal.currentAmount)} saved of {inr(goal.targetAmount)}
                  {locked && ' · Closed'}
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/20 hover:bg-white/30" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-3">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <History className="w-4 h-4 text-purple-600" /> History
              {total > 0 && <span className="text-xs font-medium text-gray-400">{total} entries</span>}
            </h3>
            {entries.length > 0 && (
              <p className="text-xs text-gray-500 whitespace-nowrap">
                <span className="text-emerald-600 font-semibold">+{inr(added)}</span> · <span className="text-rose-600 font-semibold">-{inr(withdrawn)}</span>
              </p>
            )}
          </div>
        </>
      ) : (
        /* Desktop / tablet side panel header */
        <div className="shrink-0 px-6 pt-5 pb-5 border-b border-gray-100">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 flex items-center justify-center text-2xl shrink-0">{goal.emoji}</div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-600 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5" /> Savings history
              </p>
              <p className="mt-0.5 text-lg font-bold text-gray-900 truncate">
                {goal.title}
                {locked && (
                  <span className="ml-2 align-middle inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                    <Lock className="w-3 h-3" /> Closed
                  </span>
                )}
              </p>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-bold text-gray-900">{inr(goal.currentAmount)}</span>
              <span className="text-gray-500">of {inr(goal.targetAmount)}</span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500"
                style={{ width: `${goal.targetAmount > 0 ? Math.min(100, (goal.currentAmount / goal.targetAmount) * 100) : 0}%` }}
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-emerald-50 px-3 py-2">
              <p className="text-[11px] text-emerald-700">Added</p>
              <p className="text-sm font-bold text-emerald-700">+{inr(added)}</p>
            </div>
            <div className="rounded-xl bg-rose-50 px-3 py-2">
              <p className="text-[11px] text-rose-700">Withdrawn</p>
              <p className="text-sm font-bold text-rose-700">-{inr(withdrawn)}</p>
            </div>
            <div className="rounded-xl bg-gray-50 px-3 py-2">
              <p className="text-[11px] text-gray-500">Entries</p>
              <p className="text-sm font-bold text-gray-900">{total}</p>
            </div>
          </div>
          {hasMore && <p className="mt-2 text-[11px] text-gray-400">Totals cover the entries loaded so far.</p>}
        </div>
      )}


      {locked && (
        <div className="mx-4 sm:mx-5 mt-3 flex items-start gap-2 px-3 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs">
          <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>This goal is closed, so its history is view only. Reopen it from the goal card to edit or delete entries.</span>
        </div>
      )}

      <div className={`px-3 pb-4 overflow-y-auto ${isMobile ? '' : 'flex-1 min-h-0 pt-2'}`}>
        {error && <p className="px-2 py-6 text-center text-sm text-red-600">{error}</p>}
        {!error && entries.length === 0 && (
          <div className="py-10 flex flex-col items-center text-center text-gray-400">
            {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <p className="text-sm">No savings entries for this goal yet.</p>}
          </div>
        )}
        <ul className="divide-y divide-gray-100">
          {entries.map((e) => {
            const isAdd = e.transaction_type === 'ADD';
            const SourceIcon = e.source === 'UPI CASH' ? CreditCard : Banknote;
            if (editingId === e.id && !locked) {
              return (
                <EntryEditor
                  key={e.id}
                  entry={e}
                  onCancel={() => setEditingId(null)}
                  onSaved={async (updated) => {
                    setEditingId(null);
                    setEntries((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
                    toast.success('Entry updated. Goal total adjusted.');
                    markChanged();
                    await Promise.all([refreshSavings(), refreshBalances()]).catch(() => {});
                  }}
                />
              );
            }
            return (
              <li key={e.id} className="flex items-center gap-3 px-2 py-3">
                <div className={`p-2 rounded-xl shrink-0 ${isAdd ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                  {isAdd ? <ArrowDownToLine className="w-4 h-4" /> : <ArrowUpFromLine className="w-4 h-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {isAdd ? 'Added' : e.spent_on ? `Spent on ${e.spent_on}` : 'Withdrawn'}
                    {e.note && <span className="font-normal text-gray-500"> · {e.note}</span>}
                  </p>
                  <p className="text-xs text-gray-500 flex items-center gap-1.5">
                    {format(new Date(`${e.date}T00:00:00`), 'd MMM yyyy')}
                    <span className="inline-flex items-center gap-1">
                      · <SourceIcon className="w-3 h-3" /> {e.source === 'UPI CASH' ? 'UPI' : 'Cash'}
                    </span>
                  </p>
                </div>
                <span className={`text-sm font-bold whitespace-nowrap ${isAdd ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {isAdd ? '+' : '-'}
                  {inr(Number(e.amount))}
                </span>
                {!locked && (
                <>
                <button
                  type="button"
                  onClick={() => setEditingId(e.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-purple-600 hover:bg-purple-50"
                  aria-label="Edit entry"
                  title="Edit entry"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete(e)}
                  className="p-1.5 -mr-1 -ml-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                  aria-label="Delete entry"
                  title="Delete entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                </>
                )}
              </li>
            );
          })}
        </ul>
        {hasMore && (
          <button
            type="button"
            onClick={() => load(page + 1, false)}
            disabled={loading}
            className="mt-2 w-full py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 inline-flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />} Load more
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {isMobile ? (
        <Drawer open={!!goal} onOpenChange={(o) => !o && onClose()}>
          <DrawerContent className="bg-white overflow-hidden max-h-[88vh]">
            <DrawerTitle className="sr-only">{goal?.title} history</DrawerTitle>
            <DrawerDescription className="sr-only">Savings added to and withdrawn from this goal</DrawerDescription>
            <div className="overflow-y-auto mt-3 pb-[env(safe-area-inset-bottom)]">{body}</div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Sheet open={!!goal} onOpenChange={(o) => !o && onClose()}>
          <SheetContent side="right" className="bg-white p-0 gap-0 w-full sm:max-w-md [&>button:last-child]:hidden">
            <SheetTitle className="sr-only">{goal?.title} history</SheetTitle>
            <SheetDescription className="sr-only">Savings added to and withdrawn from this goal</SheetDescription>
            {body}
          </SheetContent>
        </Sheet>
      )}

      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.transaction_type === 'ADD'
                ? 'The amount comes off the goal and goes back to your balance.'
                : 'The withdrawal is undone and the amount goes back into the goal.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-red-600 hover:bg-red-700 text-white">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
