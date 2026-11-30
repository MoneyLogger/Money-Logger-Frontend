import { motion } from 'motion/react';
import { useData } from '../context/DataContext';
import { Trophy, Lock } from 'lucide-react';

export function AchievementsPanel() {
  const { savingsStats: stats } = useData();

  // Unlocked from live savings stats
  const allAchievements = [
    { id: '1', title: 'First Goal Created', description: 'Created your first savings goal', icon: '🎯', requirement: 'Create 1 goal', unlocked: stats.totalGoals >= 1 },
    { id: '2', title: '₹50K Saver', description: 'Saved ₹50,000 in total', icon: '💰', requirement: 'Save ₹50,000', unlocked: stats.totalSaved >= 50000 },
    { id: '3', title: 'Monthly Saver', description: 'Saved money this month', icon: '🔥', requirement: 'Save this month', unlocked: stats.monthlySavings > 0 },
    { id: '4', title: 'Goal Crusher', description: 'Completed your first savings goal', icon: '⚡', requirement: 'Complete 1 goal', unlocked: stats.completedGoals >= 1 },
    { id: '5', title: 'Level 5 Saver', description: 'Reached level 5', icon: '⭐', requirement: 'Reach level 5', unlocked: stats.level >= 5 },
    { id: '6', title: 'Triple Threat', description: 'Manage 3 goals simultaneously', icon: '🎭', requirement: '3 active goals', unlocked: stats.activeGoals >= 3 },
    { id: '7', title: '₹100K Club', description: 'Saved ₹100,000 in total', icon: '💎', requirement: 'Save ₹100,000', unlocked: stats.totalSaved >= 100000 },
    { id: '8', title: 'Healthy Saver', description: 'Saving health score of 80+', icon: '🌟', requirement: 'Health score 80', unlocked: stats.savingHealthScore >= 80 },
  ];

  const unlockedCount = allAchievements.filter((a) => a.unlocked).length;

  return (
    <section className="mb-8 sm:mb-12">
      <div className="flex items-end justify-between gap-3 mb-4 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
          Achievements
        </h2>
        <span className="text-xs sm:text-sm font-medium text-gray-500">
          <span className="text-purple-600 font-bold">{unlockedCount}</span> / {allAchievements.length} unlocked
        </span>
      </div>

      <div className="mb-4 sm:mb-6 h-2 rounded-full bg-gray-200/70 overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${(unlockedCount / allAchievements.length) * 100}%` }}
          transition={{ duration: 0.8 }}
          className="h-full rounded-full bg-gradient-to-r from-yellow-400 via-orange-500 to-pink-500"
        />
      </div>

      <div className="md:hidden grid grid-cols-2 gap-3">
        {allAchievements.map((achievement, index) => {
          const isUnlocked = achievement.unlocked;

          return (
            <motion.div
              key={achievement.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              whileHover={isUnlocked ? { y: -3 } : {}}
              className={`relative h-full flex flex-col items-center text-center p-3 sm:p-5 rounded-2xl border overflow-hidden transition-shadow ${
                isUnlocked
                  ? 'bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 border-amber-200 shadow-md hover:shadow-lg'
                  : 'bg-white/60 border-dashed border-gray-300'
              }`}
            >
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl mb-2 sm:mb-3 ${
                  isUnlocked ? 'bg-white shadow-sm' : 'bg-gray-100 grayscale'
                }`}
              >
                {isUnlocked ? achievement.icon : <Lock className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />}
              </div>

              <h3 className={`text-sm sm:text-base font-bold leading-tight mb-1 ${isUnlocked ? 'text-gray-900' : 'text-gray-500'}`}>
                {achievement.title}
              </h3>

              <p className={`text-xs sm:text-sm leading-snug mb-3 flex-1 ${isUnlocked ? 'text-gray-600' : 'text-gray-400'}`}>
                {isUnlocked ? achievement.description : achievement.requirement}
              </p>

              {isUnlocked ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-200/80 text-amber-800 text-[11px] font-semibold">
                  <Trophy className="w-3 h-3" /> Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[11px] font-medium">
                  <Lock className="w-3 h-3" /> Locked
                </span>
              )}

              {isUnlocked && (
                <motion.div
                  initial={{ x: '-150%' }}
                  animate={{ x: '150%' }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 4 }}
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-12"
                />
              )}
            </motion.div>
          );
        })}
      </div>
      {/* Tablet / desktop: compact horizontal tiles */}
      <div className="hidden md:grid md:grid-cols-2 2xl:grid-cols-4 gap-3">
        {allAchievements.map((a, index) => (
          <motion.div
            key={a.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl border transition-colors ${
              a.unlocked ? 'bg-gradient-to-r from-amber-50 to-orange-50/60 border-amber-200' : 'bg-white/70 border-gray-200/80'
            }`}
          >
            <div
              className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center text-2xl ${
                a.unlocked ? 'bg-white shadow-sm' : 'bg-gray-100'
              }`}
            >
              {a.unlocked ? a.icon : <Lock className="w-5 h-5 text-gray-400" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold truncate ${a.unlocked ? 'text-gray-900' : 'text-gray-600'}`}>{a.title}</p>
              <p className="text-xs text-gray-500 truncate">{a.unlocked ? a.description : a.requirement}</p>
            </div>
            {a.unlocked ? (
              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-800 text-[11px] font-semibold">
                <Trophy className="w-3 h-3" /> Unlocked
              </span>
            ) : (
              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-[11px] font-medium">
                <Lock className="w-3 h-3" /> Locked
              </span>
            )}
          </motion.div>
        ))}
      </div>
    </section>
  );
}
