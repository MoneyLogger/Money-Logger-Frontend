import { ReactNode, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ArrowUpCircle, ArrowDownCircle, ArrowRightLeft, PiggyBank, CreditCard, Banknote, Calendar, Tag, Pin, Trash2, Check, FlaskConical, X, FileText, Pencil, Lock } from 'lucide-react';
import { DashboardTx, toNum } from '../lib/api';
import { useIsMobile } from './ui/use-mobile';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from './ui/sheet';
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from './ui/drawer';
import { TransactionEditForm } from './TransactionEditForm';
import { formatINR } from '../lib/money';
import { useData } from '../context/DataContext';

interface Props {
  transaction: DashboardTx | null;
  onClose: () => void;
  onPin: (t: DashboardTx) => void;
  onConfirm: (t: DashboardTx) => void;
  onDelete: (t: DashboardTx) => void;
  /** Called after an edit is saved, with the updated row. */
  onSaved: (t: DashboardTx) => void;
}

const typeInfo = (t: DashboardTx) => {
  switch (t.transaction_type) {
    case 'INCOME':
      return { label: 'Income', icon: ArrowUpCircle, sign: '+', text: 'text-green-600', hero: 'from-green-500 to-emerald-500' };
    case 'EXPENSE':
      return { label: 'Expense', icon: ArrowDownCircle, sign: '-', text: 'text-red-600', hero: 'from-red-500 to-pink-500' };
    case 'SWITCH':
      return { label: 'Money transfer', icon: ArrowRightLeft, sign: '', text: 'text-blue-600', hero: 'from-blue-500 to-indigo-500' };
    default:
      return {
        label: t.savings_action === 'WITHDRAW' ? 'Savings withdrawal' : 'Savings deposit',
        icon: PiggyBank,
        sign: t.savings_action === 'WITHDRAW' ? '+' : '',
        text: 'text-purple-600',
        hero: 'from-purple-500 to-fuchsia-500',
      };
  }
};

function Row({ icon: Icon, label, children }: { icon: typeof Tag; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <div className="p-2 rounded-xl bg-gray-100 text-gray-500 shrink-0">
        <Icon className="w-4 h-4" />
      </div>
      <span className="text-sm text-gray-500 flex-1">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right">{children}</span>
    </div>
  );
}

function HeroAction({
  icon: Icon,
  label,
  onClick,
  tone,
  active = false,
}: {
  icon: typeof Tag;
  label: string;
  onClick: () => void;
  tone: 'purple' | 'blue' | 'red' | 'green';
  active?: boolean;
}) {
  const tones = {
    purple: 'text-purple-600',
    blue: 'text-blue-600',
    red: 'text-red-600',
    green: 'text-emerald-600',
  } as const;
  return (
    <button onClick={onClick} className="group flex flex-col items-center gap-1 w-14" aria-label={label}>
      <span
        className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg shadow-black/15 ring-2 transition-transform group-hover:-translate-y-0.5 group-active:scale-95 ${
          active ? 'bg-purple-600 text-white ring-white' : `bg-white ${tones[tone]} ring-white/60`
        }`}
      >
        <Icon className={`w-[18px] h-[18px] ${active ? 'fill-current' : ''}`} strokeWidth={2.25} />
      </span>
      <span className="text-[11px] font-semibold text-white drop-shadow-sm">{label}</span>
    </button>
  );
}

/** A savings entry whose goal is closed is view only (no edit / delete). */
function useClosedGoal(t: DashboardTx) {
  const { savingsGoals } = useData();
  if (!t.savings_goal_id || !t.savings_action) return null;
  const goal = savingsGoals.find((g) => Number(g.id) === t.savings_goal_id);
  return goal?.isClosed ? goal : null;
}

function ClosedNote({ title, light }: { title: string; light?: boolean }) {
  return (
    <p className={`inline-flex items-center gap-1.5 text-xs ${light ? 'text-white/90' : 'text-slate-500'}`}>
      <Lock className="w-3.5 h-3.5 shrink-0" /> “{title}” is closed. Reopen the goal to edit or delete this entry.
    </p>
  );
}

function Body({ t, onClose, onPin, onConfirm, onDelete, onEdit }: Omit<Props, 'transaction' | 'onSaved'> & { t: DashboardTx; onEdit: () => void }) {
  const info = typeInfo(t);
  const Icon = info.icon;
  const isWhatIf = t.is_whatif;
  const isLedger = !t.is_whatif && !t.savings_action;
  const closedGoal = useClosedGoal(t);
  const MethodIcon = t.money_type === 'UPI CASH' ? CreditCard : Banknote;
  const method =
    t.transaction_type === 'SWITCH'
      ? t.switch_direction === 'UPI_TO_HAND'
        ? 'UPI → Hand cash'
        : 'Hand cash → UPI'
      : t.money_type === 'UPI CASH'
        ? 'UPI'
        : 'Hand cash';

  const tiles: { icon: typeof Tag; label: string; value: string }[] = [
    { icon: Calendar, label: 'Date', value: format(new Date(t.date), 'EEE, d MMM yyyy') },
    { icon: Tag, label: 'Category', value: t.category || '—' },
    { icon: t.transaction_type === 'SWITCH' ? ArrowRightLeft : MethodIcon, label: 'Method', value: method },
    t.savings_action
      ? { icon: PiggyBank, label: 'Savings', value: t.savings_action === 'ADD' ? 'Added to goal' : 'Withdrawn' }
      : { icon: FileText, label: 'Reference', value: `#${t.id}` },
  ];

  return (
    <div>
      {/* Compact header: type pill, amount, actions */}
      <div className={`relative px-4 pt-3 pb-4 bg-gradient-to-br ${info.hero} text-white`}>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-xs font-semibold">
            <Icon className="w-3.5 h-3.5" /> {info.label}
            {isWhatIf && (
              <span className="ml-1 inline-flex items-center gap-1 px-1.5 rounded-full bg-amber-300 text-amber-900 text-[10px] font-bold">
                <FlaskConical className="w-3 h-3" /> What-If
              </span>
            )}
          </span>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/20 hover:bg-white/30" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="mt-2 text-center text-3xl font-bold tracking-tight">
          {info.sign}{formatINR(toNum(t.amount))}
        </p>
        {closedGoal ? (
          <div className="mt-3 flex justify-center text-center">
            <ClosedNote title={closedGoal.title} light />
          </div>
        ) : (
        <div className="mt-3 flex items-start justify-center gap-3">
          {isWhatIf && <HeroAction icon={Check} label="Confirm" tone="green" onClick={() => onConfirm(t)} />}
          <HeroAction icon={Pencil} label="Edit" tone="purple" onClick={onEdit} />
          {isLedger && <HeroAction icon={Pin} label={t.is_pinned ? 'Pinned' : 'Pin'} tone="blue" active={t.is_pinned} onClick={() => onPin(t)} />}
          <HeroAction icon={Trash2} label="Delete" tone="red" onClick={() => onDelete(t)} />
        </div>
        )}
      </div>

      {/* Details */}
      <div className="p-4 space-y-3">
        {t.description && <p className="text-base font-semibold text-gray-900 break-words leading-snug">{t.description}</p>}
        <div className="grid grid-cols-2 gap-2">
          {tiles.map((tile) => {
            const TIcon = tile.icon;
            return (
              <div key={tile.label} className="rounded-xl bg-gray-50 px-3 py-2 min-w-0">
                <p className="flex items-center gap-1 text-[11px] text-gray-500">
                  <TIcon className="w-3 h-3" /> {tile.label}
                </p>
                <p className="text-sm font-semibold text-gray-900 truncate" title={tile.value}>
                  {tile.value}
                </p>
              </div>
            );
          })}
        </div>
        {isWhatIf && (
          <p className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            Simulated transaction. Confirm it to save it for real.
          </p>
        )}
      </div>
    </div>
  );
}

const amountTone = (t: DashboardTx) =>
  t.transaction_type === 'INCOME'
    ? { text: 'text-emerald-600', chip: 'bg-emerald-50 text-emerald-700' }
    : t.transaction_type === 'EXPENSE'
      ? { text: 'text-red-600', chip: 'bg-red-50 text-red-700' }
      : t.transaction_type === 'SWITCH'
        ? { text: 'text-blue-600', chip: 'bg-blue-50 text-blue-700' }
        : { text: 'text-purple-600', chip: 'bg-purple-50 text-purple-700' };

/** Big-screen layout: a calm side panel with a details list and a bottom action bar. */
function DesktopBody({ t, onClose, onPin, onConfirm, onDelete, onEdit }: Omit<Props, 'transaction' | 'onSaved'> & { t: DashboardTx; onEdit: () => void }) {
  const info = typeInfo(t);
  const tone = amountTone(t);
  const Icon = info.icon;
  const isWhatIf = t.is_whatif;
  const isLedger = !t.is_whatif && !t.savings_action;
  const closedGoal = useClosedGoal(t);
  const MethodIcon = t.transaction_type === 'SWITCH' ? ArrowRightLeft : t.money_type === 'UPI CASH' ? CreditCard : Banknote;
  const method =
    t.transaction_type === 'SWITCH'
      ? t.switch_direction === 'UPI_TO_HAND'
        ? 'UPI → Hand cash'
        : 'Hand cash → UPI'
      : t.money_type === 'UPI CASH'
        ? 'UPI'
        : 'Hand cash';

  const rows: { icon: typeof Tag; label: string; value: ReactNode }[] = [
    { icon: Calendar, label: 'Date', value: format(new Date(t.date), 'EEEE, d MMMM yyyy') },
    {
      icon: Tag,
      label: 'Category',
      value: <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">{t.category || '—'}</span>,
    },
    { icon: MethodIcon, label: 'Payment method', value: method },
    ...(t.savings_action
      ? [{ icon: PiggyBank, label: 'Savings', value: t.savings_action === 'ADD' ? 'Added to a goal' : 'Withdrawn from a goal' }]
      : []),
    { icon: FileText, label: 'Reference', value: `#${t.id}` },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 pt-5 pb-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${tone.chip}`}>
            <Icon className="w-3.5 h-3.5" /> {info.label}
          </span>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className={`mt-4 text-4xl font-bold tracking-tight ${tone.text}`}>
          {info.sign}{formatINR(toNum(t.amount))}
        </p>
        <p className="mt-1.5 text-base font-medium text-gray-800 break-words">
          {t.description || <span className="text-gray-400">No description</span>}
        </p>
        {(t.is_pinned || isWhatIf) && (
          <div className="mt-3 flex gap-2 flex-wrap">
            {t.is_pinned && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold">
                <Pin className="w-3 h-3 fill-current" /> Pinned
              </span>
            )}
            {isWhatIf && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
                <FlaskConical className="w-3 h-3" /> What-If
              </span>
            )}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-1">Details</p>
        <dl className="divide-y divide-gray-100">
          {rows.map((row) => {
            const RIcon = row.icon;
            return (
              <div key={row.label} className="flex items-center gap-3 py-3">
                <dt className="flex items-center gap-2 text-sm text-gray-500 w-40 shrink-0">
                  <RIcon className="w-4 h-4 text-gray-400" /> {row.label}
                </dt>
                <dd className="flex-1 text-sm font-medium text-gray-900 text-right">{row.value}</dd>
              </div>
            );
          })}
        </dl>
        {isWhatIf && (
          <p className="mt-3 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            This is a simulated transaction. Confirm it to save it for real.
          </p>
        )}
      </div>

      {/* Actions */}
      {closedGoal ? (
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60">
          <ClosedNote title={closedGoal.title} />
        </div>
      ) : (
      <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex items-center gap-2">
        {isWhatIf && (
          <button
            onClick={() => onConfirm(t)}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            <Check className="w-4 h-4" /> Confirm
          </button>
        )}
        <button
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow"
        >
          <Pencil className="w-4 h-4" /> Edit
        </button>
        {isLedger && (
          <button
            onClick={() => onPin(t)}
            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border text-sm font-semibold ${
              t.is_pinned ? 'border-purple-200 bg-purple-50 text-purple-700' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Pin className={`w-4 h-4 ${t.is_pinned ? 'fill-current' : ''}`} /> {t.is_pinned ? 'Unpin' : 'Pin'}
          </button>
        )}
        <button
          onClick={() => onDelete(t)}
          className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-red-200 bg-white text-red-600 text-sm font-semibold hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4" /> Delete
        </button>
      </div>
      )}
    </div>
  );
}

/** Transaction details as a popup card: bottom sheet on phones, centered dialog on larger screens. */
export function TransactionDetail({ transaction, onClose, onSaved, ...actions }: Props) {
  const isMobile = useIsMobile();
  const [editing, setEditing] = useState(false);

  // Always open a newly selected transaction in view mode.
  const key = transaction ? `${transaction.is_whatif ? 'w' : transaction.savings_action ? 's' : 'l'}-${transaction.id}` : '';
  useEffect(() => setEditing(false), [key]);

  const content = transaction ? (
    editing ? (
      <TransactionEditForm
        transaction={transaction}
        onCancel={() => setEditing(false)}
        onSaved={(t) => {
          setEditing(false);
          onSaved(t);
        }}
      />
    ) : (
      <Body t={transaction} onClose={onClose} onEdit={() => setEditing(true)} {...actions} />
    )
  ) : null;
  const open = !!transaction;
  const onOpenChange = (o: boolean) => !o && onClose();
  const title = transaction?.description || 'Transaction details';

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="bg-white overflow-hidden max-h-[90vh]">
          <DrawerTitle className="sr-only">{title}</DrawerTitle>
          <DrawerDescription className="sr-only">Transaction details and actions</DrawerDescription>
          <div className="overflow-y-auto mt-3 pb-[env(safe-area-inset-bottom)]">
            {content}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  const desktopContent = transaction ? (
    editing ? (
      <div className="h-full overflow-y-auto">
        <TransactionEditForm
          transaction={transaction}
          onCancel={() => setEditing(false)}
          onSaved={(t) => {
            setEditing(false);
            onSaved(t);
          }}
        />
      </div>
    ) : (
      <DesktopBody t={transaction} onClose={onClose} onEdit={() => setEditing(true)} {...actions} />
    )
  ) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="bg-white p-0 gap-0 w-full sm:max-w-md [&>button:last-child]:hidden">
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <SheetDescription className="sr-only">Transaction details and actions</SheetDescription>
        {desktopContent}
      </SheetContent>
    </Sheet>
  );
}
