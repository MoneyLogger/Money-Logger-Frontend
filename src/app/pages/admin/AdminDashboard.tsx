import { motion } from 'motion/react';
import { useData } from '../../context/DataContext';
import { api, toNum } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { Users, TrendingUp, Wallet, Target, Activity, Zap, Shield, Brain } from 'lucide-react';
import { LiveActivityRadar } from '../../components/admin/LiveActivityRadar';
import { QuickStatsGrid } from '../../components/admin/QuickStatsGrid';
import { PlatformCharts } from '../../components/admin/PlatformCharts';
import { AIInsightsDashboard } from '../../components/admin/AIInsightsDashboard';

export function AdminDashboard() {
  const { savingsGoals, notes, dataVersion } = useData();
  const { data: stats } = useApi(() => api.getStats(), [dataVersion]);
  const { data: txPage } = useApi(() => api.getDashboardTransactions({ page: 1 }), [dataVersion]);

  // Calculate admin stats
  const totalUsers = 1247; // Mock
  const activeUsers = 892; // Mock
  const totalTransactions = txPage?.total_count ?? 0;
  const totalMoneyTracked = toNum(stats?.total_income);
  const totalSavings = savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  const predictionAccuracy = 94.7; // Mock
  const dailyActiveUsers = 456; // Mock
  const platformGrowth = 23.4; // Mock

  const kpiCards = [
    {
      title: 'Total Users',
      value: totalUsers.toLocaleString(),
      change: '+12.5%',
      icon: Users,
      gradient: 'from-blue-500 to-cyan-500',
      trend: [20, 35, 45, 55, 60, 75, 80],
    },
    {
      title: 'Active Users',
      value: activeUsers.toLocaleString(),
      change: '+8.2%',
      icon: Activity,
      gradient: 'from-green-500 to-emerald-500',
      trend: [30, 40, 38, 50, 55, 65, 70],
    },
    {
      title: 'Transactions',
      value: totalTransactions.toLocaleString(),
      change: '+18.9%',
      icon: TrendingUp,
      gradient: 'from-purple-500 to-pink-500',
      trend: [15, 25, 40, 35, 50, 60, 75],
    },
    {
      title: 'Money Tracked',
      value: `₹${(totalMoneyTracked / 1000000).toFixed(2)}M`,
      change: '+25.7%',
      icon: Wallet,
      gradient: 'from-orange-500 to-amber-500',
      trend: [10, 30, 25, 45, 60, 70, 85],
    },
    {
      title: 'Total Savings',
      value: `₹${(totalSavings / 1000).toFixed(0)}K`,
      change: '+31.2%',
      icon: Target,
      gradient: 'from-emerald-500 to-teal-500',
      trend: [5, 20, 35, 40, 55, 70, 80],
    },
    {
      title: 'AI Accuracy',
      value: `${predictionAccuracy}%`,
      change: '+2.1%',
      icon: Brain,
      gradient: 'from-violet-500 to-purple-500',
      trend: [85, 87, 90, 91, 92, 93, 94.7],
    },
    {
      title: 'Daily Active',
      value: dailyActiveUsers.toLocaleString(),
      change: '+5.8%',
      icon: Zap,
      gradient: 'from-pink-500 to-rose-500',
      trend: [200, 250, 300, 350, 400, 420, 456],
    },
    {
      title: 'Growth Rate',
      value: `+${platformGrowth}%`,
      change: '+4.3%',
      icon: Shield,
      gradient: 'from-cyan-500 to-blue-500',
      trend: [10, 12, 15, 18, 20, 22, 23.4],
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
          Command Center
        </h1>
        <p className="text-gray-400 text-lg">Financial Intelligence Dashboard</p>
      </motion.div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {kpiCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ scale: 1.02, y: -5 }}
              className="relative p-6 rounded-3xl bg-gradient-to-br from-gray-900/50 to-gray-800/30 border border-gray-700/50 backdrop-blur-xl overflow-hidden group"
            >
              {/* Glow Effect */}
              <div className={`absolute -top-20 -right-20 w-40 h-40 bg-gradient-to-br ${card.gradient} opacity-20 blur-3xl group-hover:opacity-30 transition-opacity`} />

              <div className="relative z-10">
                {/* Icon */}
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.gradient} flex items-center justify-center mb-4 shadow-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>

                {/* Label */}
                <p className="text-gray-400 text-sm mb-2">{card.title}</p>

                {/* Value */}
                <div className="flex items-end gap-3 mb-3">
                  <motion.p
                    key={card.value}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-3xl font-bold text-white"
                  >
                    {card.value}
                  </motion.p>
                  <span className={`text-sm font-semibold mb-1 ${card.change.startsWith('+') ? 'text-green-400' : 'text-red-400'}`}>
                    {card.change}
                  </span>
                </div>

                {/* Mini Trend Chart */}
                <div className="flex items-end gap-1 h-8">
                  {card.trend.map((height, i) => (
                    <motion.div
                      key={i}
                      initial={{ height: 0 }}
                      animate={{ height: `${height}%` }}
                      transition={{ delay: index * 0.05 + i * 0.02 }}
                      className={`flex-1 bg-gradient-to-t ${card.gradient} rounded-t opacity-60`}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Main Charts */}
        <div className="lg:col-span-2">
          <PlatformCharts />
        </div>

        {/* Live Activity */}
        <div>
          <LiveActivityRadar />
        </div>
      </div>

      {/* Quick Stats & AI Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <QuickStatsGrid />
        <AIInsightsDashboard />
      </div>
    </div>
  );
}
