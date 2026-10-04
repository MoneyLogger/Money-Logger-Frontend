import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { SavingsGoal, useData } from '../context/DataContext';
import { Plus, Minus, Trash2, Clock, CheckCircle2, PauseCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Progress } from './ui/progress';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { toast } from 'sonner';
import Confetti from 'react-confetti';
import { errorMessage } from '../lib/api';

interface SavingsGoalCardProps {
  goal: SavingsGoal;
  onQuickAdd: (goalId: string) => void;
  onWithdraw: (goalId: string) => void;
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

export function SavingsGoalCard({ goal, onQuickAdd, onWithdraw, index }: SavingsGoalCardProps) {
  const { deleteSavingsGoal } = useData();
  const [showActions, setShowActions] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  const progress = goal.progress;
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  const config = statusConfig[goal.status] ?? statusConfig.active;
  const StatusIcon = config.icon;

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

  // Celebrate if the goal was completed in the last few seconds
  useEffect(() => {
    if (goal.status === 'completed' && Date.now() - new Date(goal.updatedAt).getTime() < 5000) {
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
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 }}
        whileHover={{ scale: 1.02, y: -5 }}
        onHoverStart={() => setShowActions(true)}
        onHoverEnd={() => setShowActions(false)}
        className={`relative p-6 rounded-3xl bg-gradient-to-br from-white via-blue-50/30 to-purple-50/30 border border-purple-200/50 shadow-lg hover:shadow-2xl transition-all overflow-hidden ${
          goal.status === 'completed' ? 'opacity-90' : ''
        }`}
      >
        {/* Decorative Background */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-200/30 to-pink-200/30 rounded-full blur-3xl -mr-10 -mt-10" />

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-start justify-between mb-4">
            <div className="text-5xl mb-2">{goal.emoji}</div>
            <div className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${config.bg} ${config.color}`}>
              <span>{config.emoji}</span>
              <span>{config.label}</span>
            </div>
          </div>

          {/* Title */}
          <h3 className="text-xl font-bold text-gray-900 mb-4 line-clamp-2">
            {goal.title}
          </h3>

          {/* Progress */}
          <div className="mb-4">
            <div className="flex justify-between items-baseline mb-2">
              <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                ₹{goal.currentAmount.toLocaleString()}
              </span>
              <span className="text-sm text-gray-600">
                / ₹{goal.targetAmount.toLocaleString()}
              </span>
            </div>
            <Progress value={progress} className="h-3" />
            <div className="flex justify-between items-center mt-2">
              <span className="text-sm font-semibold text-purple-600">
                {Math.round(progress)}% Complete
              </span>
              {remaining > 0 && (
                <span className="text-sm text-gray-600">
                  ₹{remaining.toLocaleString()} left
                </span>
              )}
            </div>
          </div>

          {/* Deadline */}
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
            <Clock className="w-4 h-4" />
            {goal.status === 'completed' ? (
              <span className="text-green-600 font-medium">Achieved!</span>
            ) : daysRemaining === null ? (
              <span>No deadline</span>
            ) : daysRemaining > 0 ? (
              <span>{daysRemaining} days remaining</span>
            ) : (
              <span className="text-red-600">Overdue</span>
            )}
          </div>

          {/* Actions */}
          {goal.status !== 'completed' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: showActions ? 1 : 0, y: showActions ? 0 : 10 }}
              className="flex gap-2"
            >
              <Button
                onClick={handleQuickAdd}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-xl"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Money
              </Button>
              {goal.currentAmount > 0 && (
                <Button
                  onClick={() => onWithdraw(goal.id)}
                  variant="outline"
                  className="px-3 border-purple-200 text-purple-600 hover:bg-purple-50 rounded-xl"
                  title="Withdraw"
                >
                  <Minus className="w-4 h-4" />
                </Button>
              )}
              <Button
                onClick={() => setShowDeleteDialog(true)}
                variant="outline"
                className="px-3 border-red-200 text-red-600 hover:bg-red-50 rounded-xl"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </motion.div>
          )}

          {/* Completed Badge */}
          {goal.status === 'completed' && (
            <div className="flex items-center justify-center gap-2 p-3 bg-gradient-to-r from-green-100 to-emerald-100 rounded-xl border border-green-200">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <span className="text-green-700 font-semibold">Goal Achieved! 🎉</span>
            </div>
          )}
          {goal.status === 'completed' && (
            <div className="flex gap-2 mt-3">
              <Button
                onClick={() => onWithdraw(goal.id)}
                variant="outline"
                className="flex-1 border-purple-200 text-purple-600 hover:bg-purple-50 rounded-xl"
              >
                <Minus className="w-4 h-4 mr-1" />
                Withdraw
              </Button>
              <Button
                onClick={() => setShowDeleteDialog(true)}
                variant="outline"
                className="px-3 border-red-200 text-red-600 hover:bg-red-50 rounded-xl"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </motion.div>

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
