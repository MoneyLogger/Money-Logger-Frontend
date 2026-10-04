import { motion } from 'motion/react';
import { Brain, Zap, TrendingUp, AlertCircle } from 'lucide-react';

export function AIInsightsDashboard() {
  const insights = [
    {
      type: 'warning',
      message: '23 users may run out of money in next 7 days',
      icon: AlertCircle,
      color: 'from-red-500 to-orange-500',
    },
    {
      type: 'trend',
      message: 'Overspending detected in 156 accounts',
      icon: TrendingUp,
      color: 'from-orange-500 to-amber-500',
    },
    {
      type: 'prediction',
      message: 'Platform growth projected at +28% next month',
      icon: Zap,
      color: 'from-green-500 to-emerald-500',
    },
  ];

  return (
    <div className="p-6 rounded-3xl bg-gradient-to-br from-gray-900/50 to-gray-800/30 border border-gray-700/50 backdrop-blur-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="relative">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0.8, 0.5] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="absolute inset-0 rounded-xl bg-violet-500/50 blur-lg"
          />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">AI Insights</h3>
          <p className="text-xs text-gray-400">Predictive analytics</p>
        </div>
      </div>

      <div className="space-y-3">
        {insights.map((insight, index) => {
          const Icon = insight.icon;
          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="p-4 rounded-2xl bg-gray-800/30 border border-gray-700/30 hover:border-gray-600/50 transition-all group"
            >
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${insight.color} flex items-center justify-center flex-shrink-0`}>
                  <Icon className="w-4 h-4 text-white" />
                </div>
                <p className="text-sm text-gray-300 group-hover:text-white transition-colors flex-1">
                  {insight.message}
                </p>
              </div>
            </motion.div>
          );
        })}

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-violet-500/10 to-purple-500/10 border border-violet-500/30"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-300">AI Prediction Accuracy</span>
            <span className="text-lg font-bold text-violet-400">94.7%</span>
          </div>
          <div className="mt-2 w-full h-2 bg-gray-800 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '94.7%' }}
              transition={{ duration: 1.5, delay: 0.5 }}
              className="h-full bg-gradient-to-r from-violet-500 to-purple-500"
            />
          </div>
        </motion.div>
      </div>
    </div>
  );
}
