import { FormEvent, useMemo, useState } from 'react';
import { CategoryDropdown } from './CategoryDropdown';
import { ArrowUpCircle, ArrowDownCircle, ArrowRightLeft, CreditCard, Banknote, ArrowLeft, Loader2 } from 'lucide-react';
import { api, errorMessage, toNum, DashboardTx, TxInput, MoneyType, SwitchDirection } from '../lib/api';
import { useApi } from '../lib/useApi';
import { formatINR } from '../lib/money';

interface Props {
  transaction: DashboardTx;
  onCancel: () => void;
  onSaved: (updated: DashboardTx) => void;
}

type EditType = 'INCOME' | 'EXPENSE' | 'SWITCH';

const input =
  'w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-400';
const label = 'block text-xs font-medium text-gray-600 mb-1.5';

/** Savings rows show "Saved to X" / "Withdrew from X" when the entry has no note; don't treat that as the note. */
function savingsNote(t: DashboardTx) {
  const goal = t.category.replace(/^Savings:\s*/, '');
  const fallback = t.savings_action === 'ADD' ? `Saved to ${goal}` : `Withdrew from ${goal}`;
  return t.description === fallback ? '' : t.description;
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon: typeof CreditCard; active: string }[];
}) {
  return (
    <div className={`grid gap-2`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const Icon = o.icon;
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl border-2 text-sm font-medium transition-colors ${
              on ? o.active : 'border-gray-200 text-gray-600 hover:border-gray-300'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const methodOptions = [
  { value: 'UPI CASH' as MoneyType, label: 'UPI', icon: CreditCard, active: 'border-indigo-500 bg-indigo-50 text-indigo-700' },
  { value: 'HAND CASH' as MoneyType, label: 'Hand cash', icon: Banknote, active: 'border-green-500 bg-green-50 text-green-700' },
];

export function TransactionEditForm({ transaction: t, onCancel, onSaved }: Props) {
  const isSavings = !!t.savings_action;
  const isWhatIf = t.is_whatif;

  const [type, setType] = useState<EditType>((t.transaction_type === 'SAVING' ? 'EXPENSE' : t.transaction_type) as EditType);
  const [amount, setAmount] = useState(String(toNum(t.amount)));
  const [date, setDate] = useState(t.date.slice(0, 10));
  const [category, setCategory] = useState(t.category);
  const [method, setMethod] = useState<MoneyType>(t.money_type);
  const [direction, setDirection] = useState<SwitchDirection>(t.switch_direction ?? 'UPI_TO_HAND');
  const [description, setDescription] = useState(isSavings ? savingsNote(t) : t.description);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const { data: cats } = useApi(() => (isSavings ? Promise.resolve(null) : api.getCategories()), [isSavings]);
  const { data: balances } = useApi(
    () => (isSavings ? Promise.resolve(null) : api.getBalances(isWhatIf ? undefined : t.id)),
    [t.id, isSavings, isWhatIf],
  );

  const categoryOptions = useMemo(() => {
    const list = cats?.categories ?? [];
    return t.category && t.transaction_type !== 'SWITCH' && !list.includes(t.category) ? [t.category, ...list] : list;
  }, [cats, t.category, t.transaction_type]);

  const spendFrom: MoneyType | null =
    type === 'EXPENSE' ? method : type === 'SWITCH' ? (direction === 'UPI_TO_HAND' ? 'UPI CASH' : 'HAND CASH') : null;
  const available = balances && spendFrom ? (spendFrom === 'UPI CASH' ? balances.upi_balance : balances.hand_balance) : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const amt = Number(amount);
    if (!(amt > 0)) return setError('Enter an amount greater than 0.');
    if (!date) return setError('Pick a date.');
    if (!isSavings && type !== 'SWITCH' && !category.trim()) return setError('Pick a category.');

    setSaving(true);
    try {
      if (isSavings) {
        const body: Record<string, unknown> = {};
        if (amt !== toNum(t.amount)) body.amount = amt;
        if (method !== t.money_type) body.source = method;
        if (date !== t.date.slice(0, 10)) body.date = date;
        if (description.trim() !== savingsNote(t)) body.note = description.trim();
        if (Object.keys(body).length) await api.updateSavingsTransaction(t.id, body);
        onSaved({ ...t, amount: String(amt), money_type: method, date, description: description.trim() || t.description });
      } else {
        const body: Partial<TxInput> = {};
        if (type !== t.transaction_type) body.transaction_type = type;
        if (amt !== toNum(t.amount)) body.amount = amt;
        if (date !== t.date.slice(0, 10)) body.date = date;
        if (type === 'SWITCH') {
          if (direction !== t.switch_direction || body.transaction_type) body.switch_direction = direction;
        } else {
          if (category !== t.category || body.transaction_type) body.category = category;
          if (method !== t.money_type || body.transaction_type) body.money_type = method;
        }
        if (description.trim() !== t.description) body.description = description.trim();
        if (Object.keys(body).length) {
          if (isWhatIf) await api.updateWhatIf(t.id, body);
          else await api.updateTransaction(t.id, body);
        }
        onSaved({
          ...t,
          transaction_type: type,
          amount: String(amt),
          date,
          category: type === 'SWITCH' ? 'Money Transfer' : category,
          money_type: type === 'SWITCH' ? t.money_type : method,
          switch_direction: type === 'SWITCH' ? direction : null,
          description: description.trim(),
        });
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col">
      <div className="flex items-center gap-2 px-5 pt-5 pb-3 border-b border-gray-100">
        <button type="button" onClick={onCancel} className="p-1.5 -ml-1.5 rounded-lg text-gray-500 hover:bg-gray-100" aria-label="Back to details">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h3 className="font-bold text-gray-900 leading-tight">Edit {isSavings ? 'savings entry' : 'transaction'}</h3>
          {isWhatIf && <p className="text-xs text-amber-700">Simulated (What-If). Not saved for real.</p>}
          {isSavings && <p className="text-xs text-gray-500">{t.category.replace(/^Savings:\s*/, 'Goal: ')}</p>}
        </div>
      </div>

      <div className="px-5 py-4 space-y-4">
        {!isSavings && (
          <div>
            <span className={label}>Type</span>
            <Segmented
              value={type}
              onChange={setType}
              options={[
                { value: 'INCOME', label: 'Income', icon: ArrowUpCircle, active: 'border-green-500 bg-green-50 text-green-700' },
                { value: 'EXPENSE', label: 'Expense', icon: ArrowDownCircle, active: 'border-red-500 bg-red-50 text-red-700' },
                { value: 'SWITCH', label: 'Transfer', icon: ArrowRightLeft, active: 'border-blue-500 bg-blue-50 text-blue-700' },
              ]}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="edit-amount">Amount (₹)</label>
            <input
              id="edit-amount"
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`${input} font-semibold`}
              required
            />
          </div>
          <div>
            <label className={label} htmlFor="edit-date">Date</label>
            <input id="edit-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} required />
          </div>
        </div>
        {available != null && (
          <p className={`-mt-2 text-xs ${Number(amount) > available ? 'text-red-600' : 'text-gray-500'}`}>
            Available in {spendFrom === 'UPI CASH' ? 'UPI' : 'hand cash'}: {formatINR(available)}
          </p>
        )}

        {!isSavings && type === 'SWITCH' ? (
          <div>
            <span className={label}>Direction</span>
            <Segmented
              value={direction}
              onChange={setDirection}
              options={[
                { value: 'UPI_TO_HAND', label: 'UPI → Cash', icon: ArrowRightLeft, active: 'border-blue-500 bg-blue-50 text-blue-700' },
                { value: 'HAND_TO_UPI', label: 'Cash → UPI', icon: ArrowRightLeft, active: 'border-blue-500 bg-blue-50 text-blue-700' },
              ]}
            />
          </div>
        ) : (
          <>
            {!isSavings && (
              <div>
                <span className={label} id="edit-category-label">Category</span>
                <CategoryDropdown
                  value={category}
                  onChange={setCategory}
                  options={categoryOptions}
                  labelId="edit-category-label"
                  triggerClassName={input}
                />
              </div>
            )}
            <div>
              <span className={label}>{isSavings ? 'Source' : 'Payment method'}</span>
              <Segmented value={method} onChange={setMethod} options={methodOptions} />
            </div>
          </>
        )}

        <div>
          <label className={label} htmlFor="edit-desc">{isSavings ? 'Note' : 'Description'}</label>
          <input
            id="edit-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={200}
            placeholder="Optional"
            className={input}
          />
        </div>

        {error && <p className="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</p>}
      </div>

      <div className="px-5 pb-5 pt-1 flex gap-2">
        <button type="button" onClick={onCancel} className="flex-1 py-3 rounded-xl border border-gray-200 font-semibold text-gray-700 hover:bg-gray-50">
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-[2] inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold disabled:opacity-60"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
