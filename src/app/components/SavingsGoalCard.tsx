import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { SavingsGoal, useData } from '../context/DataContext';
import { Plus, Minus, Trash2, Clock, CheckCircle2, PauseCircle, History, Lock, LockOpen, Loader2 } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { toast } from 'sonner';
import Confetti from 'react-confetti';
import { errorMessage } from '../lib/api';
import { formatINR, subMoney } from '../lib/money';

interface SavingsGoalCardProps {
  goal: SavingsGoal;
  onQuickAdd: (goalId: string) => void;
  onWithdraw: (goalId: string) => void;
  /** Opens this goal's savings history. */
  onHistory: (goal: SavingsGoal) => void;
  index: number;
}

const statusConfig = {
  'completed': {
    icon: CheckCircle2,
    label: 'Completed',
    color: 'text-blue-600',
    bg: 'bg-blue-100',
    emoji: '✅',
  },
  'active': {
    icon: Clock,
    label: 'Active',
    color: 'text-purple-600',
    bg: 'bg-purple-100',
    emoji: '⏳',
  },
  'paused': {
    icon: PauseCircle,
    label: 'Paused',
    color: 'text-gray-600',
    bg: 'bg-gray-100',
    emoji: '⏸️',
  },
};

const closedConfig = { icon: Lock, label: 'Closed', color: 'text-slate-600', bg: 'bg-slate-100', emoji: '🔒' };

export function SavingsGoalCard({ goal, onQuickAdd, onWithdraw, onHistory, index }: SavingsGoalCardProps) {
  const { deleteSavingsGoal, closeSavingsGoal, reopenSavingsGoal } = useData();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showCloseDialog, setShowCloseDialog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const closed = goal.isClosed;
  const closedOn = goal.closedAt ? new Date(goal.closedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const progress = goal.progress;
  const remaining = Math.max(0, subMoney(goal.targetAmount, goal.currentAmount));
  const config = closed ? closedConfig : statusConfig[goal.status] ?? statusConfig.active;
  const StatusIcon = config.icon;

  const handleClose = async () => {
    setShowCloseDialog(false);
    setBusy(true);
    try {
      toast.success(await closeSavingsGoal(goal.id));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReopen = async () => {
    setBusy(true);
    try {
      toast.success(await reopenSavingsGoal(goal.id));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const daysRemaining = goal.deadline
    ? Math.ceil((new Date(goal.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const handleDelete = async () => {
    setShowDeleteDialog(false);
    try {
      await deleteSavingsGoal(goal.id);
      toast.success('Goal deleted. Its savings went back to your balance.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleQuickAdd = () => {
    if (goal.status === 'completed') {
      toast.info('This goal is already completed!');
      return;
    }
    onQuickAdd(goal.id);
  };

  // Celebrate when the goal becomes completed (not when a completed goal is closed or reopened).
  // null on first render, so a goal completed just before this page opened still celebrates.
  const prevStatus = useRef<string | null>(closed ? goal.status : null);
  useEffect(() => {
    const was = prevStatus.current;
    prevStatus.current = goal.status;
    if (goal.status === 'completed' && was !== 'completed' && Date.now() - new Date(goal.updatedAt).getTime() < 5000) {
      setShowConfetti(true);
      const t = setTimeout(() => setShowConfetti(false), 5000);
      return () => clearTimeout(t);
    }
  }, [goal.status, goal.updatedAt]);

  return (
    <>
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <Confetti
            numberOfPieces={200}
            recycle={false}
            gravity={0.3}
          />
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.06 }}
        whileHover={{ y: -3 }}
        className={`relative h-full flex flex-col p-4 rounded-2xl border shadow-sm hover:shadow-md transition-shadow ${
          closed ? 'bg-slate-50/90 border-slate-200' : `bg-white/90 border-purple-200/50 ${goal.status === 'completed' ? 'opacity-95' : ''}`
        }`}
      >
        {/* Header: emoji · title · status */}
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-2xl ${closed ? 'bg-slate-100 grayscale-[60%]' : 'bg-purple-50'}`}>{goal.emoji}</div>
          <h3 className="flex-1 min-w-0 text-base font-bold text-gray-900 truncate">{goal.title}</h3>
          <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${config.bg} ${config.color}`}>
            <StatusIcon className="w-3 h-3" />
            {config.label}
          </span>
        </div>

        {/* Amount + progress */}
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {formatINR(goal.currentAmount)}
          </span>
          <span className="text-xs text-gray-500 whitespace-nowrap">of {formatINR(goal.targetAmount)}</span>
        </div>
        <div className="mt-1.5 h-2 rounded-full bg-gray-100 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, progress)}%` }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className={`h-full rounded-full bg-gradient-to-r ${closed ? 'from-slate-400 to-slate-500' : progress >= 100 ? 'from-green-500 to-emerald-500' : 'from-blue-500 via-purple-500 to-pink-500'}`}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-purple-600">
            {Math.round(progress)}%{remaining > 0 && <span className="font-normal text-gray-500"> · {formatINR(remaining)} left</span>}
          </span>
          <span className="inline-flex items-center gap-1 text-gray-500 whitespace-nowrap">
            <Clock className="w-3 h-3" />
            {goal.status === 'completed' ? (
              <span className="text-green-600 font-medium">Achieved</span>
            ) : daysRemaining === null ? (
              'No deadline'
            ) : daysRemaining > 0 ? (
              `${daysRemaining}d left`
            ) : (
              <span className="text-red-600 font-medium">Overdue</span>
            )}
          </span>
        </div>

        {closed && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Lock className="w-3 h-3 shrink-0" />
            View only{closedOn ? ` · closed ${closedOn}` : ''}. Reopen to add, withdraw or edit.
          </p>
        )}

        {/* Actions */}
        {closed ? (
          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-1.5 mt-auto">
            <button
              type="button"
              onClick={handleReopen}
              disabled={busy}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-white border border-purple-200 text-purple-700 text-sm font-semibold hover:bg-purple-50 disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LockOpen className="w-4 h-4" />} Reopen
            </button>
            <span className="flex-1" />
            <button
              type="button"
              onClick={() => onHistory(goal)}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-gray-200 text-slate-600 text-sm font-medium hover:bg-gray-50"
              title="View history"
            >
              <History className="w-4 h-4" /> History
            </button>
          </div>
        ) : (
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-1.5 mt-auto">
          {goal.status !== 'completed' ? (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="shrink-0 inline-flex items-center justify-center gap-1 h-9 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold hover:shadow-md"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          ) : (
            <span className="shrink-0 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-green-50 text-green-700 text-sm font-semibold">
              <CheckCircle2 className="w-4 h-4" /> Goal achieved
            </span>
          )}
          <span className="flex-1" />
          <button
            type="button"
            onClick={() => onHistory(goal)}
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-gray-200 text-purple-600 hover:bg-purple-50"
            title="History"
            aria-label="History"
          >
            <History className="w-4 h-4" />
          </button>
          {goal.currentAmount > 0 && (
            <button
              type="button"
              onClick={() => onWithdraw(goal.id)}
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-gray-200 text-purple-600 hover:bg-purple-50"
              title="Withdraw"
              aria-label="Withdraw"
            >
              <Minus className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCloseDialog(true)}
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-gray-200 text-slate-600 hover:bg-slate-50"
            title="Close goal"
            aria-label="Close goal"
          >
            <Lock className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowDeleteDialog(true)}
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
            title="Delete goal"
            aria-label="Delete goal"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        )}
      </motion.div>

      {/* Close Dialog */}
      <AlertDialog open={showCloseDialog} onOpenChange={setShowCloseDialog}>
        <AlertDialogContent className="bg-white border-purple-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gray-900">Close “{goal.title}”?</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600">
              The {formatINR(goal.currentAmount)} saved stays in this goal. While it's closed you can only view it: no adding,
              no withdrawing, and its history can't be edited or deleted. You can reopen it any time.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white text-gray-700 hover:bg-purple-50 border-purple-200">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleClose} className="bg-slate-800 hover:bg-slate-900 text-white">
              Close goal
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white border-purple-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gray-900">Delete this goal?</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600">
              All savings in this goal will be released back to your spendable balance.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white text-gray-700 hover:bg-purple-50 border-purple-200">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete Goal
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
