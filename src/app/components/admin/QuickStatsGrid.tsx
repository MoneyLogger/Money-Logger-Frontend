import { motion } from 'motion/react';
import { TrendingUp, TrendingDown, Activity, DollarSign } from 'lucide-react';

export function QuickStatsGrid() {
  const stats = [
    { label: 'Avg. Transaction', value: '₹2,458', change: '+12.3%', positive: true },
    { label: 'Completion Rate', value: '68.4%', change: '+5.2%', positive: true },
    { label: 'Churn Rate', value: '2.1%', change: '-0.8%', positive: true },
    { label: 'Revenue (Mock)', value: '₹45.2K', change: '+18.9%', positive: true },
  ];

  return (
    <div className="p-6 rounded-3xl bg-gradient-to-br from-gray-900/50 to-gray-800/30 border border-gray-700/50 backdrop-blur-xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center">
          <Activity className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">Quick Stats</h3>
          <p className="text-xs text-gray-400">Key platform metrics</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className="p-4 rounded-2xl bg-gray-800/30 border border-gray-700/30 hover:border-gray-600/50 transition-all"
          >
            <p className="text-xs text-gray-400 mb-2">{stat.label}</p>
            <div className="flex items-end gap-2 mb-2">
              <p className="text-2xl font-bold text-white">{stat.value}</p>
            </div>
            <div className="flex items-center gap-1">
              {stat.positive ? (
                <TrendingUp className="w-3 h-3 text-green-400" />
              ) : (
                <TrendingDown className="w-3 h-3 text-red-400" />
              )}
              <span className={`text-xs font-semibold ${stat.positive ? 'text-green-400' : 'text-red-400'}`}>
                {stat.change}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
