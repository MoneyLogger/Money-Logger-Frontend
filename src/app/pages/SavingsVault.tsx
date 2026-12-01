import { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';
import { motion } from 'motion/react';
import { Plus, Wallet, TrendingUp, Target, Award, Zap, Lock } from 'lucide-react';
import { Button } from '../components/ui/button';
import { SavingsGoalCard } from '../components/SavingsGoalCard';
import { AIInsightsCard } from '../components/AIInsightsCard';
import { SavingsAnalytics } from '../components/SavingsAnalytics';
import { CreateGoalModal } from '../components/CreateGoalModal';
import { AddSavingsModal } from '../components/AddSavingsModal';
import { AchievementsPanel } from '../components/AchievementsPanel';
import { GoalHistory } from '../components/GoalHistory';
import { formatINR } from '../lib/money';

export function SavingsVault() {
  const { savingsGoals, balances: balance, savingsStats: stats, refreshSavings, refreshBalances } = useData();
  const [historyGoalId, setHistoryGoalId] = useState<string | null>(null);
  const [isCreateGoalOpen, setIsCreateGoalOpen] = useState(false);
  const [isAddSavingsOpen, setIsAddSavingsOpen] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<string>('');
  const [savingsMode, setSavingsMode] = useState<'add' | 'withdraw'>('add');

  useEffect(() => {
    refreshSavings().catch(() => {});
    refreshBalances().catch(() => {});
  }, [refreshSavings, refreshBalances]);

  const activeGoals = savingsGoals.filter(g => !g.isClosed && g.status !== 'completed');
  const completedGoals = savingsGoals.filter(g => !g.isClosed && g.status === 'completed');
  const closedGoals = savingsGoals.filter(g => g.isClosed);

  const handleQuickAdd = (goalId: string) => {
    setSavingsMode('add');
    setSelectedGoalId(goalId);
    setIsAddSavingsOpen(true);
  };

  const handleWithdraw = (goalId: string) => {
    setSavingsMode('withdraw');
    setSelectedGoalId(goalId);
    setIsAddSavingsOpen(true);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-end justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
            Savings Vault
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Lock your money, unlock your dreams 🔐</p>
        </div>
        <button
          onClick={() => setIsCreateGoalOpen(true)}
          className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow-md"
        >
          <Plus className="w-4 h-4" /> New goal
        </button>
      </div>

      {/* Summary tiles: compact, colourful */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 mb-3">
        {[
          { label: 'Total saved', value: `${formatINR(stats.totalSaved)}`, icon: Wallet, bg: 'from-blue-500 to-purple-600' },
          { label: 'Spendable', value: `${formatINR(balance.spendable)}`, icon: TrendingUp, bg: 'from-green-500 to-emerald-600' },
          { label: 'This month', value: `${formatINR(stats.monthlySavings)}`, icon: Target, bg: 'from-pink-500 to-rose-600' },
          { label: 'Health score', value: `${stats.savingHealthScore}`, suffix: '/100', icon: Zap, bg: 'from-orange-500 to-amber-600' },
        ].map((t, i) => {
          const TIcon = t.icon;
          return (
            <motion.div
              key={t.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`px-3.5 py-3 rounded-2xl bg-gradient-to-br ${t.bg} text-white shadow-sm min-w-0`}
            >
              <p className="flex items-center gap-1.5 text-xs text-white/85">
                <TIcon className="w-3.5 h-3.5" /> {t.label}
              </p>
              <p className="mt-1 text-lg sm:text-2xl font-bold truncate">
                {t.value}
                {t.suffix && <span className="text-sm font-medium text-white/75"> {t.suffix}</span>}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Level: one compact row */}
      <div className="mb-6 sm:mb-8 px-3.5 py-3 rounded-2xl bg-white/80 border border-purple-200/70">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold text-sm">
            {stats.level}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900 truncate">
              Level {stats.level} saver <span className="font-normal text-gray-500">· {Math.round(stats.xp)}% to level {stats.level + 1}</span>
            </p>
            <div className="mt-1.5 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${stats.xp}%` }}
                transition={{ duration: 1, delay: 0.3 }}
                className="h-full bg-gradient-to-r from-purple-600 to-pink-600"
              />
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 whitespace-nowrap">
            <Award className="w-4 h-4 text-purple-600" /> {stats.activeGoals} active · {stats.completedGoals} done
            {closedGoals.length > 0 && ` · ${closedGoals.length} closed`}
          </span>
        </div>
      </div>

      {/* AI Insights */}
      <AIInsightsCard />

      {/* Active Goals */}
      {activeGoals.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center gap-2">
            <Target className="w-6 h-6 text-purple-600" />
            Active Goals
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6 items-stretch">
            {activeGoals.map((goal, index) => (
              <SavingsGoalCard
                key={goal.id}
                goal={goal}
                onQuickAdd={handleQuickAdd}
                onWithdraw={handleWithdraw}
                onHistory={(g) => setHistoryGoalId(g.id)}
                index={index}
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed Goals */}
      {completedGoals.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center gap-2">
            <Award className="w-6 h-6 text-green-600" />
            Completed Goals
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6 items-stretch">
            {completedGoals.map((goal, index) => (
              <SavingsGoalCard
                key={goal.id}
                goal={goal}
                onQuickAdd={handleQuickAdd}
                onWithdraw={handleWithdraw}
                onHistory={(g) => setHistoryGoalId(g.id)}
                index={index}
              />
            ))}
          </div>
        </div>
      )}

      {/* Closed Goals: view only until reopened */}
      {closedGoals.length > 0 && (
        <div className="mb-12">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1 flex items-center gap-2">
            <Lock className="w-6 h-6 text-slate-500" />
            Closed Goals
          </h2>
          <p className="text-sm text-gray-500 mb-4 sm:mb-6">View only. Reopen a goal to add, withdraw or edit its history.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6 items-stretch">
            {closedGoals.map((goal, index) => (
              <SavingsGoalCard
                key={goal.id}
                goal={goal}
                onQuickAdd={handleQuickAdd}
                onWithdraw={handleWithdraw}
                onHistory={(g) => setHistoryGoalId(g.id)}
                index={index}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {savingsGoals.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-20"
        >
          <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center">
            <Target className="w-16 h-16 text-purple-400" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">No Savings Goals Yet</h3>
          <p className="text-gray-600 mb-8 max-w-md mx-auto">
            Start your wealth journey! Create your first savings goal and watch your dreams come true.
          </p>
          <Button
            onClick={() => setIsCreateGoalOpen(true)}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 sm:px-8 py-5 sm:py-6 text-base sm:text-lg rounded-2xl shadow-lg shadow-purple-500/30"
          >
            <Plus className="w-6 h-6 mr-2" />
            Create Your First Goal
          </Button>
        </motion.div>
      )}

      {/* Analytics */}
      <SavingsAnalytics />

      {/* Achievements */}
      <AchievementsPanel />

      {/* Floating Action Button (Mobile) */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="md:hidden fixed right-4 z-40 bottom-[calc(5.25rem+env(safe-area-inset-bottom))]"
      >
        <Button
          onClick={() => setIsCreateGoalOpen(true)}
          className="w-14 h-14 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-2xl shadow-purple-500/50"
        >
          <Plus className="w-7 h-7" />
        </Button>
      </motion.div>

      {/* Goal history */}
      <GoalHistory goal={savingsGoals.find((g) => g.id === historyGoalId) ?? null} onClose={() => setHistoryGoalId(null)} />

      {/* Modals */}
      <CreateGoalModal isOpen={isCreateGoalOpen} onClose={() => setIsCreateGoalOpen(false)} />
      <AddSavingsModal
        isOpen={isAddSavingsOpen}
        onClose={() => {
          setIsAddSavingsOpen(false);
          setSelectedGoalId('');
        }}
        preselectedGoalId={selectedGoalId}
        mode={savingsMode}
      />
    </div>
  );
}
