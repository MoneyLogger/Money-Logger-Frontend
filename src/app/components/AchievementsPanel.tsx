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

  return (
    <div className="mb-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Trophy className="w-6 h-6 text-purple-600" />
        Achievements
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {allAchievements.map((achievement, index) => {
          const isUnlocked = achievement.unlocked;

          return (
            <motion.div
              key={achievement.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.05 }}
              whileHover={isUnlocked ? { scale: 1.05 } : {}}
              className={`relative p-6 rounded-3xl border-2 overflow-hidden ${
                isUnlocked
                  ? 'bg-gradient-to-br from-yellow-50 via-orange-50 to-yellow-50 border-yellow-300 shadow-lg'
                  : 'bg-gray-100 border-gray-300 opacity-60'
              }`}
            >
              {/* Decorative Background */}
              {isUnlocked && (
                <div className="absolute inset-0 bg-gradient-to-br from-yellow-200/20 to-orange-200/20" />
              )}

              <div className="relative z-10">
                {/* Icon */}
                <div className="text-5xl mb-3 text-center filter">
                  {isUnlocked ? achievement.icon : '🔒'}
                </div>

                {/* Title */}
                <h3 className={`text-lg font-bold text-center mb-2 ${isUnlocked ? 'text-gray-900' : 'text-gray-600'}`}>
                  {isUnlocked ? achievement.title : '???'}
                </h3>

                {/* Description */}
                <p className={`text-sm text-center mb-3 ${isUnlocked ? 'text-gray-700' : 'text-gray-500'}`}>
                  {isUnlocked ? achievement.description : achievement.requirement}
                </p>

                {/* Unlocked Date or Lock Icon */}
                {isUnlocked ? (
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-200 text-yellow-800 text-xs font-semibold">
                      <Trophy className="w-3 h-3" />
                      Unlocked
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gray-200 text-gray-600 text-xs">
                      <Lock className="w-3 h-3" />
                      Locked
                    </div>
                  </div>
                )}
              </div>

              {/* Shine Effect for Unlocked */}
              {isUnlocked && (
                <motion.div
                  initial={{ x: '-100%', opacity: 0 }}
                  animate={{ x: '200%', opacity: [0, 1, 0] }}
                  transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12"
                />
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
