import { useState } from 'react';
import { useData } from '../context/DataContext';
import { Heart, TrendingDown, TrendingUp, AlertTriangle, Calendar, DollarSign, Activity, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';

export function Survival() {
  const { dataVersion } = useData();
  const [range, setRange] = useState({ start: '', end: '' });
  const [applied, setApplied] = useState({ start: '', end: '' });

  const { data, error, loading } = useApi(
    () => api.getSurvival(applied.start || undefined, applied.end || undefined),
    [applied.start, applied.end, dataVersion],
  );

  if (!data) {
    return (
      <div className="py-20 text-center text-gray-500">
        {error ? <p className="text-red-600">{error}</p> : loading ? 'Loading survival data…' : null}
      </div>
    );
  }

  const balance = { total: data.available_funds };
  const daysRemaining = data.days_left;
  const avgDailySpend = data.avg_daily_spend;
  const safeDailySpend = daysRemaining > 0 ? Math.max(0, data.spendable_balance) / daysRemaining : Math.max(0, data.spendable_balance);
  const daysUntilBroke = data.days_until_broke ?? Infinity;
  const brokeDate = data.broke_date ? format(new Date(data.broke_date), 'MMM dd, yyyy') : 'Never';
  const healthScore = data.health_score;
  const todaySpent = data.today_expense;
  const atRisk = !data.survive;

  // Health thresholds from the API: >= 80 Healthy, >= 50 Caution, < 50 Risk
  const getHealthColor = (score: number) => {
    if (score >= 80) return { color: 'green', label: data.health_status, gradient: 'from-green-500 to-emerald-500' };
    if (score >= 50) return { color: 'yellow', label: data.health_status, gradient: 'from-yellow-500 to-orange-500' };
    return { color: 'red', label: data.health_status, gradient: 'from-red-500 to-pink-500' };
  };

  const healthStatus = getHealthColor(healthScore);

  const last7Days = data.week_data.map(d => ({
    date: `${d.day} ${d.date}`,
    income: d.income,
    expense: d.expense,
  }));

  const insights = data.insights;

  const isCustomRange = !!(data.start_date && data.end_date);

  return (
    <div className="space-y-8 pb-20 md:pb-8">
      {/* Welcome Banner */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 opacity-90" />
        <div className="relative px-8 py-6 text-white text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">
            💰 Will I Run Out of Money This Month?
          </h2>
          <p className="text-blue-100 text-sm md:text-base">
            Your AI-powered financial survival prediction system
          </p>
        </div>
      </motion.div>

      {/* Period selector */}
      <div className="flex items-end gap-3 flex-wrap bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-sm p-4">
        <div>
          <label className="block text-xs text-gray-600 mb-1">From</label>
          <input
            type="date"
            value={range.start}
            onChange={(e) => setRange(r => ({ ...r, start: e.target.value }))}
            className="px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">To</label>
          <input
            type="date"
            value={range.end}
            onChange={(e) => setRange(r => ({ ...r, end: e.target.value }))}
            className="px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>
        <button
          onClick={() => setApplied(range)}
          disabled={!range.start || !range.end || range.start >= range.end}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl text-sm font-medium disabled:opacity-50"
        >
          Apply range
        </button>
        {isCustomRange && (
          <button
            onClick={() => { setRange({ start: '', end: '' }); setApplied({ start: '', end: '' }); }}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200"
          >
            Back to this month
          </button>
        )}
        <span className="text-sm text-gray-500 ml-auto">
          {isCustomRange ? `${data.start_date} → ${data.end_date}` : 'Current month'} • {data.days_in_month} days
        </span>
      </div>

      {data.warning_message && (
        <div className="px-5 py-3 rounded-2xl bg-orange-50 border border-orange-200 text-orange-800 text-sm">
          {data.warning_message}
        </div>
      )}
      
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-red-500/5 rounded-3xl" />
        <div className="relative p-8 md:p-12 backdrop-blur-sm bg-white/80 rounded-3xl border border-purple-200/50 shadow-2xl">
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              className="inline-flex items-center justify-center mb-4"
            >
              <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${healthStatus.gradient} flex items-center justify-center shadow-2xl`}>
                <Heart className="w-16 h-16 text-white" fill="white" />
              </div>
            </motion.div>
            
            <h1 className="text-4xl md:text-5xl font-bold mb-2">
              <span className={`bg-gradient-to-r ${healthStatus.gradient} bg-clip-text text-transparent`}>
                {healthScore.toFixed(0)}%
              </span>
            </h1>
            <p className="text-xl text-gray-600 mb-4">Financial Health Score</p>
            <span className={`px-6 py-2 rounded-full text-sm font-medium inline-block ${
              healthStatus.color === 'green' ? 'bg-green-100 text-green-700' :
              healthStatus.color === 'yellow' ? 'bg-yellow-100 text-yellow-700' :
              healthStatus.color === 'orange' ? 'bg-orange-100 text-orange-700' :
              'bg-red-100 text-red-700'
            }`}>
              {healthStatus.label}
            </span>
          </div>
          
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-2xl border border-blue-200/50">
              <DollarSign className="w-6 h-6 text-blue-600 mb-2" />
              <p className="text-xs text-gray-600 mb-1">Available Funds</p>
              <p className="text-xl font-bold text-blue-600">₹{balance.total.toLocaleString()}</p>
            </div>
            
            <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-2xl border border-purple-200/50">
              <TrendingDown className="w-6 h-6 text-purple-600 mb-2" />
              <p className="text-xs text-gray-600 mb-1">Avg Daily Spend</p>
              <p className="text-xl font-bold text-purple-600">₹{avgDailySpend.toFixed(0)}</p>
            </div>
            
            <div className="p-4 bg-gradient-to-br from-green-50 to-green-100/50 rounded-2xl border border-green-200/50">
              <Zap className="w-6 h-6 text-green-600 mb-2" />
              <p className="text-xs text-gray-600 mb-1">Safe Daily Spend</p>
              <p className="text-xl font-bold text-green-600">₹{safeDailySpend.toFixed(0)}</p>
            </div>
            
            <div className="p-4 bg-gradient-to-br from-orange-50 to-orange-100/50 rounded-2xl border border-orange-200/50">
              <Calendar className="w-6 h-6 text-orange-600 mb-2" />
              <p className="text-xs text-gray-600 mb-1">Days Remaining</p>
              <p className="text-xl font-bold text-orange-600">{daysRemaining}</p>
            </div>
          </div>
          
          {/* Critical Warning */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-4 rounded-2xl border ${
              atRisk 
                ? 'bg-red-50 border-red-200' 
                : 'bg-green-50 border-green-200'
            }`}>
              <div className="flex items-center gap-3">
                <AlertTriangle className={`w-6 h-6 ${
                  atRisk ? 'text-red-600' : 'text-green-600'
                }`} />
                <div className="flex-1">
                  <p className="text-xs text-gray-600 mb-1">Days Until Broke</p>
                  <p className={`text-2xl font-bold ${
                    atRisk ? 'text-red-600' : 'text-green-600'
                  }`}>
                    {daysUntilBroke === Infinity ? '∞' : daysUntilBroke}
                  </p>
                </div>
              </div>
            </div>
            
            <div className={`p-4 rounded-2xl border ${
              atRisk 
                ? 'bg-red-50 border-red-200' 
                : 'bg-green-50 border-green-200'
            }`}>
              <div className="flex items-center gap-3">
                <Calendar className={`w-6 h-6 ${
                  atRisk ? 'text-red-600' : 'text-green-600'
                }`} />
                <div className="flex-1">
                  <p className="text-xs text-gray-600 mb-1">Broke Date</p>
                  <p className={`text-lg font-bold ${
                    atRisk ? 'text-red-600' : 'text-green-600'
                  }`}>
                    {brokeDate}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* Weekly Spending Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg p-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <Activity className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold">This Week's Activity</h2>
        </div>
        
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={last7Days}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="date" stroke="#6b7280" />
            <YAxis stroke="#6b7280" />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
            />
            <Bar dataKey="income" fill="#10b981" radius={[8, 8, 0, 0]} />
            <Bar dataKey="expense" fill="#ef4444" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </motion.div>
      
      {/* Today's Spending Tracker */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg p-6"
      >
        <h2 className="text-xl font-bold mb-4">Today's Spending</h2>
        
        <div className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Spent Today</span>
              <span className="text-sm font-bold">₹{todaySpent.toFixed(0)} / ₹{safeDailySpend.toFixed(0)}</span>
            </div>
            <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${safeDailySpend > 0 ? Math.min(100, (todaySpent / safeDailySpend) * 100) : todaySpent > 0 ? 100 : 0}%` }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className={`h-full rounded-full ${
                  todaySpent > safeDailySpend 
                    ? 'bg-gradient-to-r from-red-500 to-pink-500' 
                    : 'bg-gradient-to-r from-blue-500 to-purple-500'
                }`}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 rounded-xl">
              <p className="text-xs text-gray-600 mb-1">Projected End Balance</p>
              <p className={`text-2xl font-bold ${data.projected_end_balance >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                ₹{Math.round(data.projected_end_balance).toLocaleString()}
              </p>
            </div>
            <div className="p-4 bg-purple-50 rounded-xl">
              <p className="text-xs text-gray-600 mb-1">Remaining Budget</p>
              <p className="text-2xl font-bold text-purple-600">
                ₹{Math.max(0, safeDailySpend - todaySpent).toFixed(0)}
              </p>
            </div>
            <div className="p-4 bg-green-50 rounded-xl">
              <p className="text-xs text-gray-600 mb-1">Status</p>
              <p className={`text-lg font-bold ${
                todaySpent <= safeDailySpend ? 'text-green-600' : 'text-red-600'
              }`}>
                {todaySpent <= safeDailySpend ? 'On Track' : 'Over Budget'}
              </p>
            </div>
          </div>
        </div>
      </motion.div>
      
      {/* AI Insights */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="space-y-4"
      >
        <div className="flex items-center gap-3 mb-4">
          <Zap className="w-6 h-6 text-purple-600" />
          <h2 className="text-xl font-bold">AI Insights</h2>
        </div>
        
        {insights.map((insight, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + idx * 0.1 }}
            className={`p-6 rounded-2xl border ${
              insight.type === 'danger' ? 'bg-red-50 border-red-200' :
              insight.type === 'warning' ? 'bg-orange-50 border-orange-200' :
              insight.type === 'success' ? 'bg-green-50 border-green-200' :
              'bg-blue-50 border-blue-200'
            }`}
          >
            <div className="flex items-start gap-4">
              <div className={`p-2 rounded-xl ${
                insight.type === 'danger' ? 'bg-red-200' :
                insight.type === 'warning' ? 'bg-orange-200' :
                insight.type === 'success' ? 'bg-green-200' :
                'bg-blue-200'
              }`}>
                {insight.type === 'danger' || insight.type === 'warning' ? (
                  <AlertTriangle className={`w-5 h-5 ${
                    insight.type === 'danger' ? 'text-red-600' : 'text-orange-600'
                  }`} />
                ) : insight.type === 'success' ? (
                  <TrendingUp className="w-5 h-5 text-green-600" />
                ) : (
                  <Activity className="w-5 h-5 text-blue-600" />
                )}
              </div>
              <p className={`flex-1 ${
                insight.type === 'danger' ? 'text-red-700' :
                insight.type === 'warning' ? 'text-orange-700' :
                insight.type === 'success' ? 'text-green-700' :
                'text-blue-700'
              }`}>
                {insight.message}
              </p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}