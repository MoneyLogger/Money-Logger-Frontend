import { motion } from 'motion/react';
import { useData } from '../context/DataContext';
import { Sparkles, TrendingUp, Lightbulb, Target, Calendar } from 'lucide-react';

export function AIInsightsCard() {
  const { savingsStats: stats, savingsGoals, balances } = useData();

  const insights: { icon: typeof TrendingUp; color: string; text: string }[] = [];

  if (stats.monthlySavings > 0) {
    insights.push({
      icon: TrendingUp,
      color: 'from-green-500 to-emerald-600',
      text: `You've saved ₹${stats.monthlySavings.toLocaleString()} this month. Keep up the amazing work! 🎯`,
    });
  } else {
    insights.push({
      icon: Lightbulb,
      color: 'from-orange-500 to-amber-600',
      text: `You haven't saved anything this month yet. Even a small deposit keeps the habit going! 💡`,
    });
  }

  // Goal projection based on this month's pace
  const incompleteGoals = savingsGoals.filter(g => g.status === 'active');
  if (incompleteGoals.length > 0) {
    const topGoal = [...incompleteGoals].sort((a, b) => b.progress - a.progress)[0];
    const left = Math.max(0, topGoal.targetAmount - topGoal.currentAmount);
    const months = stats.monthlySavings > 0 ? Math.ceil(left / stats.monthlySavings) : null;
    insights.push({
      icon: Target,
      color: 'from-blue-500 to-purple-600',
      text: months
        ? `At this month's pace, "${topGoal.title}" (₹${left.toLocaleString()} left) could complete in about ${months} month${months === 1 ? '' : 's'}. ${topGoal.emoji}`
        : `"${topGoal.title}" is ${Math.round(topGoal.progress)}% done, with ₹${left.toLocaleString()} to go. ${topGoal.emoji}`,
    });
  }

  if (stats.totalWithdrawn > 0) {
    insights.push({
      icon: Sparkles,
      color: 'from-pink-500 to-rose-600',
      text: `You've withdrawn ₹${stats.totalWithdrawn.toLocaleString()} of the ₹${stats.totalAdded.toLocaleString()} you've added. Try to keep withdrawals for real emergencies.`,
    });
  }

  insights.push({
    icon: Calendar,
    color: 'from-purple-500 to-indigo-600',
    text: stats.monthlySavings > 0
      ? `At this rate you'd save ₹${(stats.monthlySavings * 12).toLocaleString()} in a year! 🚀`
      : `You have ₹${balances.spendable.toLocaleString()} spendable right now. Set some aside for your goals! 🚀`,
  });

  return (
    <div className="mb-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Sparkles className="w-6 h-6 text-purple-600" />
        AI Savings Coach
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.02 }}
              className="relative p-6 rounded-3xl bg-white/80 backdrop-blur-sm border border-purple-200/50 shadow-lg overflow-hidden group"
            >
              {/* Gradient Background */}
              <div className={`absolute inset-0 bg-gradient-to-br ${insight.color} opacity-5 group-hover:opacity-10 transition-opacity`} />

              <div className="relative z-10 flex gap-4">
                {/* Icon */}
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${insight.color} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>

                {/* Content */}
                <div className="flex-1">
                  <p className="text-gray-900 font-medium leading-relaxed">
                    {insight.text}
                  </p>
                </div>
              </div>

              {/* Decorative Glow */}
              <div className={`absolute -bottom-10 -right-10 w-32 h-32 bg-gradient-to-br ${insight.color} opacity-20 rounded-full blur-3xl`} />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
