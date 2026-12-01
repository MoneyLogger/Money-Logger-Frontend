import { motion } from 'motion/react';
import { useData } from '../context/DataContext';
import { Sparkles, TrendingUp, Lightbulb, Target, Calendar } from 'lucide-react';
import { formatINR } from '../lib/money';

export function AIInsightsCard() {
  const { savingsStats: stats, savingsGoals, balances } = useData();

  const insights: { icon: typeof TrendingUp; color: string; text: string }[] = [];

  if (stats.monthlySavings > 0) {
    insights.push({
      icon: TrendingUp,
      color: 'from-green-500 to-emerald-600',
      text: `You've saved ${formatINR(stats.monthlySavings)} this month. Keep up the amazing work! 🎯`,
    });
  } else {
    insights.push({
      icon: Lightbulb,
      color: 'from-orange-500 to-amber-600',
      text: `You haven't saved anything this month yet. Even a small deposit keeps the habit going! 💡`,
    });
  }

  // Goal projection based on this month's pace
  const incompleteGoals = savingsGoals.filter(g => g.status === 'active' && !g.isClosed);
  if (incompleteGoals.length > 0) {
    const topGoal = [...incompleteGoals].sort((a, b) => b.progress - a.progress)[0];
    const left = Math.max(0, topGoal.targetAmount - topGoal.currentAmount);
    const months = stats.monthlySavings > 0 ? Math.ceil(left / stats.monthlySavings) : null;
    insights.push({
      icon: Target,
      color: 'from-blue-500 to-purple-600',
      text: months
        ? `At this month's pace, "${topGoal.title}" (${formatINR(left)} left) could complete in about ${months} month${months === 1 ? '' : 's'}. ${topGoal.emoji}`
        : `"${topGoal.title}" is ${Math.round(topGoal.progress)}% done, with ${formatINR(left)} to go. ${topGoal.emoji}`,
    });
  }

  if (stats.totalWithdrawn > 0) {
    insights.push({
      icon: Sparkles,
      color: 'from-pink-500 to-rose-600',
      text: `You've withdrawn ${formatINR(stats.totalWithdrawn)} of the ${formatINR(stats.totalAdded)} you've added. Try to keep withdrawals for real emergencies.`,
    });
  }

  insights.push({
    icon: Calendar,
    color: 'from-purple-500 to-indigo-600',
    text: stats.monthlySavings > 0
      ? `At this rate you'd save ${formatINR((stats.monthlySavings * 12))} in a year! 🚀`
      : `You have ${formatINR(balances.spendable)} spendable right now. Set some aside for your goals! 🚀`,
  });

  return (
    <section className="mb-8 sm:mb-12">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center gap-2">
        <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
        AI Savings Coach
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -2 }}
              className="relative h-full p-4 sm:p-5 rounded-2xl bg-white/80 backdrop-blur-sm border border-purple-200/50 shadow-lg overflow-hidden group"
            >
              {/* Gradient Background */}
              <div className={`absolute inset-0 bg-gradient-to-br ${insight.color} opacity-5 group-hover:opacity-10 transition-opacity`} />

              <div className="relative z-10 flex items-center gap-3 sm:gap-4">
                {/* Icon */}
                <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br ${insight.color} flex items-center justify-center flex-shrink-0 shadow-md`}>
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm sm:text-base text-gray-900 font-medium leading-snug">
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
    </section>
  );
}
