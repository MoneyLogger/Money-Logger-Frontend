import { useState } from 'react';
import { useData } from '../context/DataContext';
import { TrendingUp, BarChart3, PieChart as PieChartIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { api, toNum } from '../lib/api';
import { useApi } from '../lib/useApi';

export function Analytics() {
  const { dataVersion } = useData();
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());

  const { data, error } = useApi(() => api.getAnalytics(period.month, period.year), [period.month, period.year, dataVersion]);

  const monthShort = data?.month_name?.slice(0, 3) ?? '';

  // Daily income vs expense
  const dailyData = (data?.daily_labels ?? []).map((label, i) => ({
    date: `${monthShort} ${label.padStart(2, '0')}`,
    income: data?.daily_income[i] ?? 0,
    expense: data?.daily_expense[i] ?? 0,
  }));

  // Category breakdown (selected month)
  const categoryMap = new Map<string, { income: number; expense: number }>();
  data?.category_income.forEach(({ category, total }) => {
    categoryMap.set(category, { income: total, expense: categoryMap.get(category)?.expense ?? 0 });
  });
  data?.category_expense.forEach(({ category, total }) => {
    categoryMap.set(category, { income: categoryMap.get(category)?.income ?? 0, expense: total });
  });

  const categoryData = Array.from(categoryMap.entries())
    .map(([name, d]) => ({
      name,
      income: d.income,
      expense: d.expense,
      total: d.income + d.expense,
    }))
    .sort((a, b) => b.total - a.total);

  // Pie chart data for expenses
  const expensePieData = (data?.category_expense ?? [])
    .map(({ category, total }) => ({ name: category, value: total }))
    .filter(d => d.value > 0)
    .sort((a, b) => b.value - a.value);

  const yearlyData = (data?.month_labels ?? []).map((label, i) => ({
    month: label.slice(0, 3),
    income: data?.yearly_income[i] ?? 0,
    expense: data?.yearly_expense[i] ?? 0,
  }));

  const COLORS = [
    '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
    '#10b981', '#ef4444', '#06b6d4', '#6366f1',
    '#14b8a6', '#f97316'
  ];

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(category)) {
        newSet.delete(category);
      } else {
        newSet.add(category);
      }
      return newSet;
    });
  };

  const filteredCategoryData = selectedCategories.size === 0
    ? categoryData
    : categoryData.filter(d => selectedCategories.has(d.name));

  return (
    <div className="space-y-8 pb-20 md:pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="p-4 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl shadow-lg">
            <BarChart3 className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Analytics</h1>
            <p className="text-gray-600">Visualize your financial data</p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-xl border border-gray-200/50 shadow-sm p-1">
          <button
            onClick={() => data && setPeriod({ month: data.prev_month, year: data.prev_year })}
            className="p-2 rounded-lg hover:bg-gray-100"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="px-2 font-semibold min-w-[140px] text-center">
            {data ? `${data.month_name} ${data.selected_year}` : '…'}
          </span>
          <button
            onClick={() => data && setPeriod({ month: data.next_month, year: data.next_year })}
            className="p-2 rounded-lg hover:bg-gray-100"
            aria-label="Next month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </motion.div>

      {error && <p className="text-red-600">{error}</p>}

      {data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Month Income', value: `₹${toNum(data.month_income).toLocaleString()}`, color: 'text-green-600' },
            { label: 'Month Expense', value: `₹${toNum(data.month_expense).toLocaleString()}`, color: 'text-red-600' },
            { label: 'Month Balance', value: `₹${toNum(data.month_balance).toLocaleString()}`, color: toNum(data.month_balance) >= 0 ? 'text-blue-600' : 'text-red-600' },
            { label: 'Transactions', value: data.month_transaction_count.toLocaleString(), color: 'text-purple-600' },
          ].map(card => (
            <div key={card.label} className="p-4 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-sm">
              <p className="text-xs text-gray-600 mb-1">{card.label}</p>
              <p className={`text-xl font-bold ${card.color}`}>{card.value}</p>
            </div>
          ))}
        </div>
      )}

      {data?.warning_message && (
        <div className="px-5 py-3 rounded-2xl bg-orange-50 border border-orange-200 text-orange-800 text-sm">
          {data.warning_message}
        </div>
      )}

      {/* Daily Income vs Expense Line Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg p-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <TrendingUp className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold">Daily Income vs Expense</h2>
        </div>
        
        <ResponsiveContainer width="100%" height={350}>
          <LineChart data={dailyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="date" 
              stroke="#6b7280"
              tick={{ fontSize: 12 }}
              interval="preserveStartEnd"
            />
            <YAxis stroke="#6b7280" />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
              formatter={(value: number) => `₹${value.toLocaleString()}`}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="income" 
              stroke="#10b981" 
              strokeWidth={3}
              dot={{ fill: '#10b981', r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line 
              type="monotone" 
              dataKey="expense" 
              stroke="#ef4444" 
              strokeWidth={3}
              dot={{ fill: '#ef4444', r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>
      
      {/* Yearly Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg p-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <BarChart3 className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold">{data?.selected_year ?? ''} Overview</h2>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={yearlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="month" stroke="#6b7280" tick={{ fontSize: 12 }} />
            <YAxis stroke="#6b7280" />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
              formatter={(value: number) => `₹${value.toLocaleString()}`}
            />
            <Legend />
            <Bar dataKey="income" fill="#10b981" radius={[8, 8, 0, 0]} />
            <Bar dataKey="expense" fill="#ef4444" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </motion.div>

      {/* Category Breakdown Bar Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg p-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <BarChart3 className="w-6 h-6 text-purple-600" />
          <h2 className="text-xl font-bold">Category Breakdown</h2>
        </div>
        
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={filteredCategoryData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis 
              dataKey="name" 
              stroke="#6b7280"
              tick={{ fontSize: 12 }}
            />
            <YAxis stroke="#6b7280" />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
              }}
              formatter={(value: number) => `₹${value.toLocaleString()}`}
            />
            <Legend />
            <Bar dataKey="income" fill="#10b981" radius={[8, 8, 0, 0]} />
            <Bar dataKey="expense" fill="#ef4444" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </motion.div>
      
      {/* Expense Distribution Pie Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg p-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <PieChartIcon className="w-6 h-6 text-pink-600" />
          <h2 className="text-xl font-bold">Expense Distribution</h2>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ResponsiveContainer width="100%" height={350}>
            <PieChart>
              <Pie
                data={expensePieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {expensePieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(255, 255, 255, 0.95)', 
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                }}
                formatter={(value: number) => `₹${value.toLocaleString()}`}
              />
            </PieChart>
          </ResponsiveContainer>
          
          <div className="space-y-3">
            <h3 className="font-bold text-gray-700 mb-4">Top Expense Categories</h3>
            {expensePieData.slice(0, 8).map((entry, index) => {
              const percentage = (entry.value / expensePieData.reduce((sum, e) => sum + e.value, 0)) * 100;
              return (
                <div key={entry.name} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="text-gray-700">{entry.name}</span>
                    </div>
                    <span className="font-bold text-gray-900">₹{entry.value.toLocaleString()}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ delay: 0.5 + index * 0.1, duration: 0.5 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
      
      {/* Interactive Category Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-gray-200/50 bg-gradient-to-r from-blue-50/50 to-purple-50/50">
          <h2 className="text-xl font-bold">Category Details</h2>
          <p className="text-sm text-gray-600 mt-1">
            Click on categories to filter the bar chart above
          </p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Income
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expense
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Net
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200/50">
              {categoryData.map((cat, index) => {
                const isSelected = selectedCategories.has(cat.name);
                const net = cat.income - cat.expense;
                
                return (
                  <motion.tr
                    key={cat.name}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.05 * index }}
                    onClick={() => toggleCategory(cat.name)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50' : 'hover:bg-gray-50/50'
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <span className="font-medium text-gray-900">{cat.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-green-600">
                      ₹{cat.income.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right font-medium text-red-600">
                      ₹{cat.expense.toLocaleString()}
                    </td>
                    <td className={`px-6 py-4 text-right font-bold ${
                      net >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {net >= 0 ? '+' : ''}₹{net.toLocaleString()}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
