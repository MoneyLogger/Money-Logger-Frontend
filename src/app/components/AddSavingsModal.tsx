import { useState, useEffect, FormEvent } from 'react';
import { useData, PaymentMethod } from '../context/DataContext';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './ui/sheet';
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from './ui/drawer';
import { useIsMobile } from './ui/use-mobile';
import { CreditCard, Banknote, PiggyBank, ArrowUpFromLine, Check, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, todayISO } from '../lib/api';
import { formatINR, subMoney, toPaise } from '../lib/money';

interface AddSavingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedGoalId?: string;
  mode?: 'add' | 'withdraw';
}

const inr = (n: number) => formatINR(n);
const field =
  'w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-400';
const label = 'block text-xs font-medium text-gray-600 mb-1.5';

export function AddSavingsModal({ isOpen, onClose, preselectedGoalId, mode = 'add' }: AddSavingsModalProps) {
  const { addToSavings, withdrawFromSavings, savingsGoals, balances: balance } = useData();
  const isMobile = useIsMobile();
  const isWithdraw = mode === 'withdraw';
  const [selectedGoalId, setSelectedGoalId] = useState('');
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState<PaymentMethod>('upi');
  const [note, setNote] = useState('');
  const [spentOn, setSpentOn] = useState('');
  const [date, setDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (preselectedGoalId) setSelectedGoalId(preselectedGoalId);
  }, [preselectedGoalId]);

  const openGoals = savingsGoals.filter((g) => !g.isClosed);
  const selectableGoals = isWithdraw ? openGoals.filter((g) => g.currentAmount > 0) : openGoals.filter((g) => g.status !== 'completed');
  const selectedGoal = savingsGoals.find((g) => g.id === selectedGoalId);
  const sourceBalance = source === 'upi' ? balance.upi : balance.cash;
  const limit = isWithdraw ? selectedGoal?.currentAmount ?? 0 : sourceBalance;
  const remaining = selectedGoal ? Math.max(0, subMoney(selectedGoal.targetAmount, selectedGoal.currentAmount)) : 0;
  const quickFill = isWithdraw ? selectedGoal?.currentAmount ?? 0 : Math.min(remaining, sourceBalance);
  const amountNum = Number(amount);
  const tooMuch = amountNum > 0 && selectedGoal != null && toPaise(amount) > toPaise(limit);

  const resetForm = () => {
    setSelectedGoalId('');
    setAmount('');
    setSource('upi');
    setNote('');
    setSpentOn('');
    setDate(todayISO());
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedGoalId) return toast.error('Choose a savings goal');
    if (!(amountNum > 0)) return toast.error('Enter an amount greater than 0');
    if (toPaise(amount) > toPaise(limit)) {
      return toast.error(
        isWithdraw ? `This goal only has ${inr(limit)} saved` : `Only ${inr(limit)} available in ${source === 'upi' ? 'UPI' : 'cash'}`,
      );
    }
    setSaving(true);
    try {
      const exact = (toPaise(amount) / 100).toFixed(2);
      const res = isWithdraw
        ? await withdrawFromSavings({ goalId: selectedGoalId, amount: exact, source, spentOn: spentOn.trim() || undefined, note: note.trim() || undefined, date })
        : await addToSavings({ goalId: selectedGoalId, amount: exact, source, note: note.trim() || undefined, date });
      if (res.queued) toast.info(res.message);
      else toast.success(res.message);
      resetForm();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const accent = isWithdraw
    ? { band: 'from-rose-500 to-orange-500', btn: 'from-rose-500 to-orange-500', icon: ArrowUpFromLine }
    : { band: 'from-blue-600 to-purple-600', btn: 'from-blue-600 to-purple-600', icon: PiggyBank };
  const HeaderIcon = accent.icon;
  const title = isWithdraw ? 'Withdraw from savings' : 'Add to savings';

  const body = (
    <form onSubmit={handleSubmit} className="flex flex-col">
      {/* Header band */}
      <div className={`relative px-5 py-4 bg-gradient-to-r ${accent.band} text-white`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <HeaderIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-lg leading-tight">{title}</p>
            <p className="text-xs text-white/80 truncate">
              {isWithdraw ? 'Take money out of a goal' : 'Move money into a goal'}
            </p>
          </div>
        </div>
        <button type="button" onClick={handleClose} className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/20 hover:bg-white/30" aria-label="Close">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-4 space-y-4">
        {/* Goal */}
        <div>
          <span className={label}>Goal</span>
          {selectableGoals.length === 0 ? (
            <p className="px-3 py-3 rounded-xl bg-gray-50 text-sm text-gray-500">
              {isWithdraw ? 'No goal has money saved yet.' : 'No active goals. Create a goal first.'}
            </p>
          ) : (
            <div role="radiogroup" className="space-y-1.5 max-h-40 overflow-y-auto p-0.5 -m-0.5">
              {selectableGoals.map((g) => {
                const on = g.id === selectedGoalId;
                const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setSelectedGoalId(g.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl border text-left transition-colors ${
                      on ? 'border-purple-400 bg-purple-50 ring-1 ring-purple-400' : 'border-gray-200 hover:border-purple-300'
                    }`}
                  >
                    <span className="text-xl shrink-0">{g.emoji}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-gray-900 truncate">{g.title}</span>
                      <span className="block h-1 mt-1 rounded-full bg-gray-100 overflow-hidden">
                        <span className="block h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500" style={{ width: `${pct}%` }} />
                      </span>
                    </span>
                    <span className="text-xs text-gray-500 whitespace-nowrap">
                      {inr(g.currentAmount)} / {inr(g.targetAmount)}
                    </span>
                    {on && <Check className="w-4 h-4 text-purple-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Amount */}
        <div>
          <label htmlFor="savings-amount" className={label}>
            Amount
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">₹</span>
            <input
              id="savings-amount"
              type="number"
              inputMode="decimal"
              min="1"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className={`${field} pl-7 text-base font-semibold ${tooMuch ? 'border-red-300 focus:ring-red-500/30 focus:border-red-400' : ''}`}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
            <span className={tooMuch ? 'text-red-600' : 'text-gray-500'}>
              {selectedGoal
                ? isWithdraw
                  ? `${inr(limit)} saved in this goal`
                  : `${inr(limit)} available in ${source === 'upi' ? 'UPI' : 'cash'}`
                : 'Choose a goal first'}
            </span>
            {selectedGoal && quickFill > 0 && (
              <button
                type="button"
                onClick={() => setAmount(String(quickFill))}
                className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-medium hover:bg-purple-100 whitespace-nowrap"
              >
                {isWithdraw ? `Withdraw all ${inr(quickFill)}` : `Complete goal ${inr(quickFill)}`}
              </button>
            )}
          </div>
        </div>

        {/* Source */}
        <div>
          <span className={label}>{isWithdraw ? 'Return money to' : 'Take money from'}</span>
          <div className="grid grid-cols-2 gap-2">
            {([
              { key: 'upi', name: 'UPI / Bank', icon: CreditCard, bal: balance.upi },
              { key: 'cash', name: 'Cash', icon: Banknote, bal: balance.cash },
            ] as const).map((o) => {
              const on = source === o.key;
              const Icon = o.icon;
              return (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => setSource(o.key)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-colors ${
                    on ? 'border-purple-400 bg-purple-50 ring-1 ring-purple-400' : 'border-gray-200 hover:border-purple-300'
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${on ? 'text-purple-600' : 'text-gray-400'}`} />
                  <span className="min-w-0">
                    <span className={`block text-sm font-semibold ${on ? 'text-purple-700' : 'text-gray-700'}`}>{o.name}</span>
                    <span className="block text-[11px] text-gray-500">{inr(o.bal)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {isWithdraw && (
          <div>
            <label htmlFor="spent-on" className={label}>
              Spent on <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <input id="spent-on" value={spentOn} onChange={(e) => setSpentOn(e.target.value)} placeholder="e.g. Medical" maxLength={100} className={field} />
            <p className="mt-1 text-[11px] text-gray-400">Leave empty to put the money back into your balance.</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="savings-date" className={label}>
              Date
            </label>
            <input id="savings-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor="savings-note" className={label}>
              Note <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <input id="savings-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" maxLength={255} className={field} />
          </div>
        </div>
      </div>

      <div className="px-5 pb-5 pt-1 flex gap-2">
        <button type="button" onClick={handleClose} className="flex-1 py-3 rounded-xl border border-gray-200 font-semibold text-gray-700 hover:bg-gray-50">
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || selectableGoals.length === 0}
          className={`flex-[2] inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r ${accent.btn} text-white font-semibold disabled:opacity-60`}
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {saving ? 'Saving…' : isWithdraw ? 'Withdraw' : 'Add to savings'}
        </button>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(o) => !o && handleClose()}>
        <DrawerContent className="bg-white overflow-hidden max-h-[92vh]">
          <DrawerTitle className="sr-only">{title}</DrawerTitle>
          <DrawerDescription className="sr-only">{isWithdraw ? 'Withdraw money from a savings goal' : 'Add money to a savings goal'}</DrawerDescription>
          <div className="overflow-y-auto mt-3 pb-[env(safe-area-inset-bottom)]">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Sheet open={isOpen} onOpenChange={(o) => !o && handleClose()}>
      <SheetContent side="right" className="bg-white p-0 gap-0 w-full sm:max-w-md overflow-y-auto [&>button:last-child]:hidden">
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <SheetDescription className="sr-only">{isWithdraw ? 'Withdraw money from a savings goal' : 'Add money to a savings goal'}</SheetDescription>
        {body}
      </SheetContent>
    </Sheet>
  );
}
