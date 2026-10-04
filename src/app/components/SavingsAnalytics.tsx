import { motion } from 'motion/react';
import { useData } from '../context/DataContext';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { BarChart, TrendingUp, DollarSign, Target } from 'lucide-react';
import { LineChart, Line, BarChart as RechartsBarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export function SavingsAnalytics() {
  const { savingsStats, dataVersion } = useData();
  const { data } = useApi(() => api.getSavingsAnalytics(), [dataVersion, savingsStats.totalSaved]);

  // Last 6 months, oldest first
  const monthlyData = (data?.monthly_data ?? []).map(m => ({
    month: m.month.slice(0, 3),
    amount: m.net,
  }));

  const completedCount = savingsStats.completedGoals;
  const activeCount = savingsStats.activeGoals;

  const pieData = [
    { name: 'Completed', value: completedCount, color: '#10b981' },
    { name: 'Active', value: activeCount, color: '#8b5cf6' },
  ];

  const comparisonData = (data?.monthly_data ?? []).map(m => ({
    category: m.month.slice(0, 3),
    withdrawn: m.withdrawn,
    added: m.added,
  }));

  return (
    <div className="mb-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <BarChart className="w-6 h-6 text-purple-600" />
        Savings Analytics
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Savings Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 rounded-3xl bg-white/80 backdrop-blur-sm border border-purple-200/50 shadow-lg"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Net Saved per Month</h3>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="amount"
                stroke="url(#colorGradient)"
                strokeWidth={3}
                dot={{ fill: '#8b5cf6', r: 6 }}
                activeDot={{ r: 8 }}
              />
              <defs>
                <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Goal Completion Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 rounded-3xl bg-white/80 backdrop-blur-sm border border-purple-200/50 shadow-lg"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
              <Target className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Goal Completion</h3>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={5}
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="text-center p-3 rounded-xl bg-green-50">
              <p className="text-2xl font-bold text-green-600">{completedCount}</p>
              <p className="text-sm text-gray-600">Completed</p>
            </div>
            <div className="text-center p-3 rounded-xl bg-purple-50">
              <p className="text-2xl font-bold text-purple-600">{activeCount}</p>
              <p className="text-sm text-gray-600">Active</p>
            </div>
          </div>
        </motion.div>

        {/* Spending vs Saving */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 rounded-3xl bg-white/80 backdrop-blur-sm border border-purple-200/50 shadow-lg lg:col-span-2"
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Added vs Withdrawn (Last 6 Months)</h3>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <RechartsBarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="category" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '12px',
                }}
              />
              <Legend />
              <Bar dataKey="added" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
              <Bar dataKey="withdrawn" fill="#ef4444" radius={[8, 8, 0, 0]} />
            </RechartsBarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </div>
  );
}
