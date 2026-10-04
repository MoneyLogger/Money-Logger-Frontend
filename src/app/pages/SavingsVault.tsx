import { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';
import { motion } from 'motion/react';
import { Plus, Wallet, TrendingUp, Target, Award, Zap } from 'lucide-react';
import { Button } from '../components/ui/button';
import { SavingsGoalCard } from '../components/SavingsGoalCard';
import { AIInsightsCard } from '../components/AIInsightsCard';
import { SavingsAnalytics } from '../components/SavingsAnalytics';
import { CreateGoalModal } from '../components/CreateGoalModal';
import { AddSavingsModal } from '../components/AddSavingsModal';
import { AchievementsPanel } from '../components/AchievementsPanel';

export function SavingsVault() {
  const { savingsGoals, balances: balance, savingsStats: stats, refreshSavings, refreshBalances } = useData();
  const [isCreateGoalOpen, setIsCreateGoalOpen] = useState(false);
  const [isAddSavingsOpen, setIsAddSavingsOpen] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<string>('');
  const [savingsMode, setSavingsMode] = useState<'add' | 'withdraw'>('add');

  useEffect(() => {
    refreshSavings().catch(() => {});
    refreshBalances().catch(() => {});
  }, [refreshSavings, refreshBalances]);

  const activeGoals = savingsGoals.filter(g => g.status !== 'completed');
  const completedGoals = savingsGoals.filter(g => g.status === 'completed');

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
    <div className="min-h-screen pb-20">
      {/* Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              Savings Vault
            </h1>
            <p className="text-gray-600 text-lg">
              Lock your money, unlock your dreams 🔐
            </p>
          </div>
          <Button
            onClick={() => setIsCreateGoalOpen(true)}
            className="hidden md:flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-6 py-6 text-lg rounded-2xl shadow-lg shadow-purple-500/30"
          >
            <Plus className="w-6 h-6" />
            New Goal
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {/* Total Saved */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="relative p-6 rounded-3xl bg-gradient-to-br from-blue-500 to-purple-600 text-white overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10" />
            <div className="relative z-10">
              <Wallet className="w-8 h-8 mb-3 opacity-80" />
              <p className="text-sm opacity-90 mb-1">Total Saved</p>
              <motion.p
                key={stats.totalSaved}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-3xl font-bold"
              >
                ₹{stats.totalSaved.toLocaleString()}
              </motion.p>
            </div>
          </motion.div>

          {/* Spendable Balance */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="relative p-6 rounded-3xl bg-gradient-to-br from-green-500 to-emerald-600 text-white overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10" />
            <div className="relative z-10">
              <TrendingUp className="w-8 h-8 mb-3 opacity-80" />
              <p className="text-sm opacity-90 mb-1">Spendable Money</p>
              <motion.p
                key={balance.spendable}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-3xl font-bold"
              >
                ₹{balance.spendable.toLocaleString()}
              </motion.p>
            </div>
          </motion.div>

          {/* Monthly Savings */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="relative p-6 rounded-3xl bg-gradient-to-br from-pink-500 to-rose-600 text-white overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10" />
            <div className="relative z-10">
              <Target className="w-8 h-8 mb-3 opacity-80" />
              <p className="text-sm opacity-90 mb-1">This Month</p>
              <motion.p
                key={stats.monthlySavings}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-3xl font-bold"
              >
                ₹{stats.monthlySavings.toLocaleString()}
              </motion.p>
            </div>
          </motion.div>

          {/* Health Score */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="relative p-6 rounded-3xl bg-gradient-to-br from-orange-500 to-amber-600 text-white overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10" />
            <div className="relative z-10">
              <Zap className="w-8 h-8 mb-3 opacity-80" />
              <p className="text-sm opacity-90 mb-1">Health Score</p>
              <div className="flex items-end gap-2">
                <motion.p
                  key={stats.savingHealthScore}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-3xl font-bold"
                >
                  {stats.savingHealthScore}
                </motion.p>
                <span className="text-xl opacity-80 mb-0.5">/100</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Level & XP Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="p-6 rounded-3xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-200 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold text-lg">
                {stats.level}
              </div>
              <div>
                <p className="font-bold text-gray-900">Level {stats.level} Saver</p>
                <p className="text-sm text-gray-600">
                  {Math.round(stats.xp)}% to Level {stats.level + 1}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-600" />
              <span className="text-sm font-medium text-gray-700">{stats.activeGoals} active • {stats.completedGoals} completed</span>
            </div>
          </div>
          <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${stats.xp}%` }}
              transition={{ duration: 1, delay: 0.6 }}
              className="h-full bg-gradient-to-r from-purple-600 to-pink-600"
            />
          </div>
        </motion.div>
      </motion.div>

      {/* AI Insights */}
      <AIInsightsCard />

      {/* Active Goals */}
      {activeGoals.length > 0 && (
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Target className="w-6 h-6 text-purple-600" />
            Active Goals
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {activeGoals.map((goal, index) => (
              <SavingsGoalCard
                key={goal.id}
                goal={goal}
                onQuickAdd={handleQuickAdd}
                onWithdraw={handleWithdraw}
                index={index}
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed Goals */}
      {completedGoals.length > 0 && (
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Award className="w-6 h-6 text-green-600" />
            Completed Goals
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {completedGoals.map((goal, index) => (
              <SavingsGoalCard
                key={goal.id}
                goal={goal}
                onQuickAdd={handleQuickAdd}
                onWithdraw={handleWithdraw}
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
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-6 text-lg rounded-2xl shadow-lg shadow-purple-500/30"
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
        className="md:hidden fixed bottom-24 right-6 z-50"
      >
        <Button
          onClick={() => setIsCreateGoalOpen(true)}
          className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-2xl shadow-purple-500/50"
        >
          <Plus className="w-8 h-8" />
        </Button>
      </motion.div>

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
