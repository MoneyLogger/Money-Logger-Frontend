import { motion } from 'motion/react';
import { useData } from '../context/DataContext';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { ChartLegend, useHiddenSeries } from './ChartLegend';
import { chartMargin, gridProps, xAxisProps, yAxisProps, tooltipProps, legendProps } from '../lib/chart';
import { BarChart, TrendingUp, DollarSign, Target } from 'lucide-react';
import { AreaChart, Area, BarChart as RechartsBarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const card = 'h-full flex flex-col p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-white/80 backdrop-blur-sm border border-purple-200/50 shadow-lg';

function CardTitle({ icon: Icon, gradient, children }: { icon: typeof Target; gradient: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <h3 className="text-base sm:text-lg font-bold text-gray-900 leading-tight">{children}</h3>
    </div>
  );
}

export function SavingsAnalytics() {
  const { savingsStats, dataVersion } = useData();
  const series = useHiddenSeries();
  const { data } = useApi(() => api.getSavingsAnalytics(), [dataVersion, savingsStats.totalSaved]);

  // Last 6 months, oldest first
  const monthlyData = (data?.monthly_data ?? []).map((m) => ({
    month: m.month.slice(0, 3),
    amount: m.net,
  }));

  const completedCount = savingsStats.completedGoals;
  const activeCount = savingsStats.activeGoals;
  const totalGoals = completedCount + activeCount;
  const completionPct = totalGoals > 0 ? Math.round((completedCount / totalGoals) * 100) : 0;

  const pieData = [
    { name: 'Completed', value: completedCount, color: '#10b981' },
    { name: 'Active', value: activeCount, color: '#8b5cf6' },
  ];

  const comparisonData = (data?.monthly_data ?? []).map((m) => ({
    month: m.month.slice(0, 3),
    withdrawn: m.withdrawn,
    added: m.added,
  }));

  return (
    <section className="mb-8 sm:mb-12">
      <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center gap-2">
        <BarChart className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
        Savings Analytics
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Monthly Savings Trend */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={card}>
          <CardTitle icon={TrendingUp} gradient="from-blue-500 to-purple-600">Net Saved per Month</CardTitle>
          <div className="flex-1 min-h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={chartMargin}>
                <defs>
                  <linearGradient id="savingsArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="month" {...xAxisProps} />
                <YAxis {...yAxisProps} />
                <Tooltip {...tooltipProps} cursor={{ stroke: '#c4b5fd', strokeWidth: 1 }} />
                <Area
                  type="monotone"
                  dataKey="amount"
                  name="Net saved"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fill="url(#savingsArea)"
                  dot={{ fill: '#8b5cf6', r: 3, strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Goal Completion Status */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className={card}>
          <CardTitle icon={Target} gradient="from-green-500 to-emerald-600">Goal Completion</CardTitle>
          <div className="flex-1 grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-2 items-center gap-4">
            <div className="relative h-[180px] sm:h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={totalGoals ? pieData : [{ name: 'None', value: 1, color: '#e5e7eb' }]} cx="50%" cy="50%" innerRadius="62%" outerRadius="90%" paddingAngle={totalGoals ? 3 : 0} stroke="none" dataKey="value">
                    {(totalGoals ? pieData : [{ color: '#e5e7eb' }]).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  {totalGoals > 0 && <Tooltip {...tooltipProps} formatter={(v: number) => `${v} goal${v === 1 ? '' : 's'}`} />}
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">{completionPct}%</span>
                <span className="text-[11px] text-gray-500">done</span>
              </div>
            </div>
            <div className="flex flex-col gap-3 min-w-[110px]">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-green-50">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <div>
                  <p className="text-xl font-bold text-green-600 leading-none">{completedCount}</p>
                  <p className="text-xs text-gray-600 mt-1">Completed</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl bg-purple-50">
                <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
                <div>
                  <p className="text-xl font-bold text-purple-600 leading-none">{activeCount}</p>
                  <p className="text-xs text-gray-600 mt-1">Active</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Added vs Withdrawn */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className={`${card} md:col-span-2`}>
          <CardTitle icon={DollarSign} gradient="from-pink-500 to-rose-600">Added vs Withdrawn (Last 6 Months)</CardTitle>
          <ChartLegend
            className="-mt-2 mb-2 -ml-2"
            hidden={series.hidden}
            onToggle={series.toggle}
            items={[
              { key: 'added', label: 'Added', color: '#8b5cf6', hasData: comparisonData.some((d) => d.added > 0) },
              { key: 'withdrawn', label: 'Withdrawn', color: '#f43f5e', hasData: comparisonData.some((d) => d.withdrawn > 0) },
            ]}
          />
          <ResponsiveContainer width="100%" height={260}>
            <RechartsBarChart data={comparisonData} margin={chartMargin} barGap={3} barCategoryGap="28%">
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="month" {...xAxisProps} />
              <YAxis {...yAxisProps} />
              <Tooltip {...tooltipProps} />
              <Bar hide={series.isHidden('added')} dataKey="added" name="Added" fill="#8b5cf6" radius={[4, 4, 0, 0]} maxBarSize={32} />
              <Bar hide={series.isHidden('withdrawn')} dataKey="withdrawn" name="Withdrawn" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={32} />
            </RechartsBarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>
    </section>
  );
}
