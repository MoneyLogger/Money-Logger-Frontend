import { ReactNode, useState } from 'react';
import { useData } from '../context/DataContext';
import { ChevronLeft, ChevronRight, ArrowUpCircle, ArrowDownCircle, Scale, Receipt, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api, toNum } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useIsMobile } from '../components/ui/use-mobile';
import { ChartLegend, useHiddenSeries } from '../components/ChartLegend';
import { chartMargin, gridProps, xAxisProps, yAxisProps, tooltipProps } from '../lib/chart';
import { formatINR } from '../lib/money';

const inr = (n: number) => formatINR(n);

/** Scatter-style point: drawn only on days that actually had money moving. */
const scatterDot =
  (color: string) =>
  ({ cx, cy, value, index }: { cx?: number; cy?: number; value?: number; index?: number }) =>
    value && value > 0 && cx != null && cy != null ? (
      <circle key={index} cx={cx} cy={cy} r={3.5} fill={color} stroke="#fff" strokeWidth={1.5} />
    ) : (
      <g key={index} />
    );

const COLORS = ['#8b5cf6', '#3b82f6', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#6366f1', '#14b8a6', '#f97316'];

function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-2xl bg-white/90 border border-gray-200/70 shadow-sm ${className}`}>{children}</div>;
}

function Stat({ icon: Icon, label, value, tint, hint }: { icon: typeof Receipt; label: string; value: string; tint: string; hint?: string }) {
  return (
    <div className="p-4 sm:p-5 min-w-0">
      <div className="flex items-center gap-1.5 text-xs text-gray-500">
        <Icon className={`w-3.5 h-3.5 ${tint}`} />
        <span className="truncate">{label}</span>
      </div>
      <p className={`mt-1.5 text-lg sm:text-xl font-bold truncate ${tint}`}>{value}</p>
      {hint && <p className="text-[11px] text-gray-400 truncate">{hint}</p>}
    </div>
  );
}

export function Analytics() {
  const isMobile = useIsMobile();
  const { dataVersion } = useData();
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [view, setView] = useState<'daily' | 'year'>('daily');
  const series = useHiddenSeries();
  const [showAllSpend, setShowAllSpend] = useState(false);

  const { data, error, loading } = useApi(() => api.getAnalytics(period.month, period.year), [period.month, period.year, dataVersion]);

  const monthShort = data?.month_name?.slice(0, 3) ?? '';
  const income = toNum(data?.month_income);
  const expense = toNum(data?.month_expense);
  const net = toNum(data?.month_balance);
  const savingsRate = income > 0 ? (net / income) * 100 : 0;

  const dailyData = (data?.daily_labels ?? []).map((label, i) => ({
    label: `${label.padStart(2, '0')} ${monthShort}`,
    income: data?.daily_income[i] ?? 0,
    expense: data?.daily_expense[i] ?? 0,
  }));
  const yearlyData = (data?.month_labels ?? []).map((label, i) => ({
    label: label.slice(0, 3),
    income: data?.yearly_income[i] ?? 0,
    expense: data?.yearly_expense[i] ?? 0,
  }));
  const yearIncome = yearlyData.reduce((s, d) => s + d.income, 0);
  const yearExpense = yearlyData.reduce((s, d) => s + d.expense, 0);

  const spend = (data?.category_expense ?? [])
    .map(({ category, total }) => ({ name: category, value: total }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
  const spendTotal = spend.reduce((s, d) => s + d.value, 0);
  const spendShown = showAllSpend ? spend : spend.slice(0, 6);

  const sources = (data?.category_income ?? [])
    .map(({ category, total }) => ({ name: category, value: total }))
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value);
  const sourcesTotal = sources.reduce((s, d) => s + d.value, 0);

  const categoryMap = new Map<string, { income: number; expense: number }>();
  data?.category_income.forEach(({ category, total }) => categoryMap.set(category, { income: total, expense: categoryMap.get(category)?.expense ?? 0 }));
  data?.category_expense.forEach(({ category, total }) => categoryMap.set(category, { income: categoryMap.get(category)?.income ?? 0, expense: total }));
  const categories = Array.from(categoryMap.entries())
    .map(([name, d]) => ({ name, ...d, net: d.income - d.expense }))
    .sort((a, b) => b.income + b.expense - (a.income + a.expense));
  const colorOf = (name: string) => {
    const i = spend.findIndex((s) => s.name === name);
    return i >= 0 ? COLORS[i % COLORS.length] : '#10b981';
  };

  const flowData = view === 'daily' ? dailyData : yearlyData;
  const flowLegend = [
    { key: 'income', label: 'Income', color: '#10b981', hasData: flowData.some((d) => d.income > 0) },
    { key: 'expense', label: 'Expense', color: '#ef4444', hasData: flowData.some((d) => d.expense > 0) },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500 mt-0.5">Where your money came from and where it went</p>
        </div>
        <div className="self-start sm:self-auto flex items-center gap-1 p-1 rounded-xl bg-white border border-gray-200">
          <button
            onClick={() => data && setPeriod({ month: data.prev_month, year: data.prev_year })}
            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 min-w-[120px] text-center text-sm font-semibold text-gray-800 whitespace-nowrap">
            {data ? `${data.month_name} ${data.selected_year}` : '…'}
          </span>
          <button
            onClick={() => data && setPeriod({ month: data.next_month, year: data.next_year })}
            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {!data && !error && <p className="py-16 text-center text-gray-500">{loading ? 'Loading analytics…' : null}</p>}

      {data && (
        <>
          {data.warning_message && (
            <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              {data.warning_message}
            </div>
          )}

          {/* Month summary */}
          <Card className="grid grid-cols-2 md:grid-cols-4 [&>*]:border-gray-100 [&>*:nth-child(odd)]:border-r [&>*:nth-child(-n+2)]:border-b md:[&>*]:border-b-0 md:[&>*:not(:last-child)]:border-r md:[&>*:last-child]:border-r-0">
            <Stat icon={ArrowUpCircle} label="Income" value={inr(income)} tint="text-emerald-600" />
            <Stat icon={ArrowDownCircle} label="Expense" value={inr(expense)} tint="text-red-600" />
            <Stat
              icon={Scale}
              label="Net"
              value={`${net < 0 ? '-' : ''}${inr(Math.abs(net))}`}
              tint={net >= 0 ? 'text-gray-900' : 'text-red-600'}
              hint={income > 0 ? `${savingsRate.toFixed(0)}% of income kept` : undefined}
            />
            <Stat icon={Receipt} label="Transactions" value={data.month_transaction_count.toLocaleString('en-IN')} tint="text-gray-900" hint={`in ${data.month_name}`} />
          </Card>

          {/* Cash flow */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">Cash flow</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {view === 'daily'
                      ? `Each day of ${data.month_name}`
                      : `${data.selected_year}: ${inr(yearIncome)} in · ${inr(yearExpense)} out`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <ChartLegend className="hidden sm:flex" items={flowLegend} hidden={series.hidden} onToggle={series.toggle} />
                  <div className="flex p-0.5 rounded-lg bg-gray-100 text-xs font-medium">
                    {(['daily', 'year'] as const).map((v) => (
                      <button
                        key={v}
                        onClick={() => setView(v)}
                        className={`px-3 py-1.5 rounded-md transition-colors ${view === v ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
                      >
                        {v === 'daily' ? 'Daily' : 'Year'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <ChartLegend className="sm:hidden mt-2 -ml-2" items={flowLegend} hidden={series.hidden} onToggle={series.toggle} />
              <div className="h-56 sm:h-72 mt-4 -mx-1">
                <ResponsiveContainer width="100%" height="100%">
                  {view === 'daily' ? (
                    <LineChart data={flowData} margin={chartMargin}>
                      <CartesianGrid {...gridProps} />
                      <XAxis dataKey="label" {...xAxisProps} minTickGap={isMobile ? 28 : 20} />
                      <YAxis {...yAxisProps} width={48} />
                      <Tooltip {...tooltipProps} cursor={{ stroke: '#c4b5fd', strokeWidth: 1 }} />
                      <Line hide={series.isHidden('income')} type="linear" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2} strokeOpacity={0.85} dot={scatterDot('#10b981')} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
                      <Line hide={series.isHidden('expense')} type="linear" dataKey="expense" name="Expense" stroke="#ef4444" strokeWidth={2} strokeOpacity={0.85} dot={scatterDot('#ef4444')} activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }} />
                    </LineChart>
                  ) : (
                    <BarChart data={flowData} margin={chartMargin} barGap={2} barCategoryGap={isMobile ? '18%' : '28%'}>
                      <CartesianGrid {...gridProps} />
                      <XAxis dataKey="label" {...xAxisProps} interval={isMobile ? 1 : 0} />
                      <YAxis {...yAxisProps} width={48} />
                      <Tooltip {...tooltipProps} />
                      <Bar hide={series.isHidden('income')} dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={22} />
                      <Bar hide={series.isHidden('expense')} dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={22} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </Card>
          </motion.div>

          {/* Spending + income sources */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 sm:gap-6">
            <Card className="lg:col-span-3 p-4 sm:p-6">
              <h2 className="font-semibold text-gray-900">Spending by category</h2>
              {spend.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-400">No expenses in {data.month_name}.</p>
              ) : (
                <div className="mt-4 flex flex-col sm:flex-row items-center gap-5 sm:gap-6">
                  <div className="relative w-44 h-44 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={spend} dataKey="value" innerRadius="68%" outerRadius="100%" paddingAngle={2} stroke="none">
                          {spend.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip {...tooltipProps} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[11px] text-gray-500">Spent</span>
                      <span className="text-lg font-bold text-gray-900">{inr(spendTotal)}</span>
                    </div>
                  </div>
                  <ul className="w-full flex-1 min-w-0 space-y-2.5">
                    {spendShown.map((s, i) => {
                      const pct = spendTotal ? (s.value / spendTotal) * 100 : 0;
                      return (
                        <li key={s.name}>
                          <div className="flex items-center gap-2 text-sm">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                            <span className="text-gray-700 truncate flex-1">{s.name}</span>
                            <span className="text-xs text-gray-400 w-9 text-right">{pct.toFixed(0)}%</span>
                            <span className="font-semibold text-gray-900 w-20 text-right whitespace-nowrap">{inr(s.value)}</span>
                          </div>
                          <div className="mt-1 ml-[18px] h-1.5 rounded-full bg-gray-100 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.6, delay: i * 0.04 }}
                              className="h-full rounded-full"
                              style={{ background: COLORS[i % COLORS.length] }}
                            />
                          </div>
                        </li>
                      );
                    })}
                    {spend.length > 6 && (
                      <li>
                        <button onClick={() => setShowAllSpend((v) => !v)} className="text-xs font-medium text-purple-600 hover:text-purple-700">
                          {showAllSpend ? 'Show less' : `Show ${spend.length - 6} more`}
                        </button>
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-2 p-4 sm:p-6">
              <div className="flex items-baseline justify-between">
                <h2 className="font-semibold text-gray-900">Income sources</h2>
                <span className="text-sm font-semibold text-emerald-600">{inr(sourcesTotal)}</span>
              </div>
              {sources.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-400">No income in {data.month_name}.</p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {sources.map((s) => {
                    const pct = sourcesTotal ? (s.value / sourcesTotal) * 100 : 0;
                    return (
                      <li key={s.name}>
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="text-gray-700 truncate">{s.name}</span>
                          <span className="font-semibold text-gray-900 whitespace-nowrap">{inr(s.value)}</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.6 }}
                            className="h-full rounded-full bg-emerald-500"
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          {/* All categories */}
          {categories.length > 0 && (
            <Card className="overflow-hidden">
              <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3">
                <h2 className="font-semibold text-gray-900">All categories</h2>
                <p className="text-xs text-gray-500 mt-0.5">Income, expense and net for {data.month_name}</p>
              </div>

              {/* Phone & tablet: tiles */}
              <div className="lg:hidden grid grid-cols-2 sm:grid-cols-3 gap-2.5 px-3 sm:px-6 pb-4 sm:pb-6">
                {categories.map((c) => {
                  const kind = c.income > 0 && c.expense > 0 ? 'both' : c.income > 0 ? 'in' : 'out';
                  return (
                    <div key={c.name} className="rounded-xl border border-gray-100 bg-gray-50/60 p-3 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colorOf(c.name) }} />
                        <span className="text-sm font-medium text-gray-800 truncate">{c.name}</span>
                      </div>
                      <p className={`mt-1.5 text-base font-bold ${c.net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {c.net >= 0 ? '+' : '-'}
                        {inr(Math.abs(c.net))}
                      </p>
                      <p className="text-[11px] text-gray-500 truncate">
                        {kind === 'both' ? (
                          <>
                            In {inr(c.income)} · Out {inr(c.expense)}
                          </>
                        ) : kind === 'in' ? (
                          'Income'
                        ) : (
                          'Expense'
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Tablet / desktop */}
              <table className="hidden lg:table w-full text-sm">
                <thead>
                  <tr className="text-xs font-medium text-gray-500 uppercase tracking-wide bg-gray-50/70 border-y border-gray-100">
                    <th className="px-6 py-2.5 text-left">Category</th>
                    <th className="px-4 py-2.5 text-right">Income</th>
                    <th className="px-4 py-2.5 text-right">Expense</th>
                    <th className="px-6 py-2.5 text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {categories.map((c) => (
                    <tr key={c.name} className="hover:bg-gray-50/60">
                      <td className="px-6 py-3">
                        <span className="inline-flex items-center gap-2.5 font-medium text-gray-900">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: colorOf(c.name) }} />
                          {c.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap text-gray-700">{c.income ? inr(c.income) : <span className="text-gray-300">—</span>}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap text-gray-700">{c.expense ? inr(c.expense) : <span className="text-gray-300">—</span>}</td>
                      <td className={`px-6 py-3 text-right whitespace-nowrap font-semibold ${c.net >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {c.net >= 0 ? '+' : '-'}
                        {inr(Math.abs(c.net))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
