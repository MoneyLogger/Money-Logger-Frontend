import { ReactNode, useState } from 'react';
import { useData } from '../context/DataContext';
import { TrendingUp, AlertTriangle, Calendar, Wallet, Gauge, ShieldCheck, Info, CalendarRange, ChevronDown, Activity, Flame, CircleCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { Popover, PopoverContent, PopoverTrigger } from '../components/ui/popover';
import { formatINR } from '../lib/money';

const inr = (n: number) => formatINR(n);

/** Accent colours by health score (API thresholds: >= 80 healthy, >= 50 caution, < 50 risk). */
function tone(score: number) {
  if (score >= 80) return { ring: '#10b981', text: 'text-emerald-600', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-200', bar: 'bg-emerald-500' };
  if (score >= 50) return { ring: '#f59e0b', text: 'text-amber-600', chip: 'bg-amber-50 text-amber-700 ring-amber-200', bar: 'bg-amber-500' };
  return { ring: '#ef4444', text: 'text-red-600', chip: 'bg-red-50 text-red-700 ring-red-200', bar: 'bg-red-500' };
}

function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-2xl bg-white/90 border border-gray-200/70 shadow-sm ${className}`}>{children}</div>;
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  return (
    <div className="relative w-32 h-32 shrink-0">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#f1f5f9" strokeWidth="10" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (pct / 100) * c }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold leading-none" style={{ color }}>{Math.round(score)}</span>
        <span className="text-[11px] text-gray-500 mt-1">health score</span>
      </div>
    </div>
  );
}

const statTones = {
  blue: { tile: 'bg-blue-50/70 border-blue-100', chip: 'bg-white text-blue-600', value: 'text-blue-700' },
  emerald: { tile: 'bg-emerald-50/70 border-emerald-100', chip: 'bg-white text-emerald-600', value: 'text-emerald-700' },
  amber: { tile: 'bg-amber-50/70 border-amber-100', chip: 'bg-white text-amber-600', value: 'text-amber-700' },
  purple: { tile: 'bg-purple-50/70 border-purple-100', chip: 'bg-white text-purple-600', value: 'text-purple-700' },
  red: { tile: 'bg-red-50/70 border-red-100', chip: 'bg-white text-red-600', value: 'text-red-700' },
} as const;
type StatTone = keyof typeof statTones;

function Stat({ icon: Icon, label, value, hint, tone }: { icon: typeof Wallet; label: string; value: string; hint?: string; tone: StatTone }) {
  const t = statTones[tone];
  return (
    <div className={`rounded-2xl border p-4 min-w-0 ${t.tile}`}>
      <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
        <span className={`p-1.5 rounded-lg shadow-sm shrink-0 ${t.chip}`}>
          <Icon className="w-3.5 h-3.5" />
        </span>
        <span className="truncate">{label}</span>
      </div>
      <p className={`mt-2.5 text-lg sm:text-xl font-bold truncate ${t.value}`}>{value}</p>
      {hint && <p className="text-[11px] text-gray-500 truncate">{hint}</p>}
    </div>
  );
}

export function Survival() {
  const { dataVersion } = useData();
  const [range, setRange] = useState({ start: '', end: '' });
  const [applied, setApplied] = useState({ start: '', end: '' });
  const [pickerOpen, setPickerOpen] = useState(false);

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

  const daysLeft = data.days_left;
  const safeDaily = daysLeft > 0 ? Math.max(0, data.spendable_balance) / daysLeft : Math.max(0, data.spendable_balance);
  const today = data.today_expense;
  const todayPct = safeDaily > 0 ? Math.min(100, (today / safeDaily) * 100) : today > 0 ? 100 : 0;
  const overToday = today > safeDaily;
  const atRisk = !data.survive;
  const brokeDate = data.broke_date ? format(new Date(data.broke_date), 'd MMM yyyy') : null;
  const t = tone(data.health_score);
  const isCustomRange = !!(data.start_date && data.end_date);
  const periodLabel = isCustomRange
    ? `${format(new Date(data.start_date!), 'd MMM')} – ${format(new Date(data.end_date!), 'd MMM yyyy')}`
    : format(new Date(), 'MMMM yyyy');
  const monthPct = data.days_in_month > 0 ? Math.min(100, (data.days_passed / data.days_in_month) * 100) : 0;

  // Week strip (the API sends a Sunday → Saturday week); keep it in date order.
  const week = [...data.week_data]
    .sort((a, b) => a.full_date.localeCompare(b.full_date))
    .map((d) => ({
      key: d.full_date,
      day: format(new Date(`${d.full_date}T00:00:00`), 'EEE'),
      income: d.income,
      expense: d.expense,
      today: d.is_today,
    }));

  const insightStyle = {
    danger: { icon: AlertTriangle, dot: 'bg-red-50 text-red-600' },
    warning: { icon: AlertTriangle, dot: 'bg-amber-50 text-amber-600' },
    success: { icon: TrendingUp, dot: 'bg-emerald-50 text-emerald-600' },
    info: { icon: Info, dot: 'bg-blue-50 text-blue-600' },
  } as const;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Survival</h1>
          <p className="text-sm text-gray-500 mt-0.5">Will your money last until the end of the period?</p>
        </div>

        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <button className="self-start sm:self-auto inline-flex items-center gap-2 pl-3 pr-2.5 py-2 rounded-xl bg-white border border-gray-200 text-sm font-medium text-gray-700 hover:border-purple-300">
              <CalendarRange className="w-4 h-4 text-purple-600" />
              {periodLabel}
              <span className="text-gray-400 font-normal">· {data.days_in_month} days</span>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 bg-white p-4 rounded-2xl">
            <p className="text-sm font-semibold text-gray-900 mb-3">Custom period</p>
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-gray-500">
                From
                <input
                  type="date"
                  value={range.start}
                  onChange={(e) => setRange((r) => ({ ...r, start: e.target.value }))}
                  className="mt-1 w-full px-2.5 py-2 text-sm text-gray-900 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                />
              </label>
              <label className="text-xs text-gray-500">
                To
                <input
                  type="date"
                  value={range.end}
                  onChange={(e) => setRange((r) => ({ ...r, end: e.target.value }))}
                  className="mt-1 w-full px-2.5 py-2 text-sm text-gray-900 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/40"
                />
              </label>
            </div>
            <div className="mt-3 flex gap-2">
              {isCustomRange && (
                <button
                  onClick={() => {
                    setRange({ start: '', end: '' });
                    setApplied({ start: '', end: '' });
                    setPickerOpen(false);
                  }}
                  className="flex-1 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  This month
                </button>
              )}
              <button
                onClick={() => {
                  setApplied(range);
                  setPickerOpen(false);
                }}
                disabled={!range.start || !range.end || range.start >= range.end}
                className="flex-1 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-blue-600 to-purple-600 text-white disabled:opacity-50"
              >
                Apply
              </button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {data.warning_message && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          {data.warning_message}
        </div>
      )}

      {/* Verdict */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5 sm:gap-8">
            <ScoreRing score={data.health_score} color={t.ring} />
            <div className="flex-1 min-w-0 w-full text-center sm:text-left">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ${t.chip}`}>
                {atRisk ? <AlertTriangle className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                {data.health_status}
              </span>
              <h2 className="mt-2 text-lg sm:text-xl font-bold text-gray-900 leading-snug">
                {atRisk ? (
                  <>At this pace you'll run out{brokeDate ? <> on <span className="text-red-600">{brokeDate}</span></> : ' soon'}.</>
                ) : (
                  <>You'll make it, with about <span className="text-emerald-600">{inr(data.projected_end_balance)}</span> left.</>
                )}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Spend up to <span className="font-semibold text-gray-800">{inr(safeDaily)}</span> a day to stay safe
                {data.days_until_broke != null && !atRisk && <> · money lasts about {data.days_until_broke} days</>}.
              </p>

              <div className="mt-4">
                <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                  <span>Day {data.days_passed} of {data.days_in_month}</span>
                  <span>{daysLeft} day{daysLeft === 1 ? '' : 's'} left</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${monthPct}%` }}
                    transition={{ duration: 0.8 }}
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Key numbers */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <Stat icon={Wallet} tone="blue" label="Available funds" value={inr(data.available_funds)} hint={`UPI ${inr(data.upi_balance)} · Cash ${inr(data.hand_balance)}`} />
        <Stat icon={Gauge} tone="emerald" label="Safe daily spend" value={inr(safeDaily)} hint="to last the period" />
        <Stat icon={Flame} tone="amber" label="Avg daily spend" value={inr(data.avg_daily_spend)} hint="so far this period" />
        <Stat icon={Calendar} tone={data.projected_end_balance >= 0 ? 'purple' : 'red'} label="Projected end" value={inr(data.projected_end_balance)} hint="if you keep this pace" />
      </div>

      {/* Today + week */}
      <div className="space-y-4 sm:space-y-6">
        <Card className="p-5 sm:p-6 lg:flex lg:items-center lg:gap-10">
          <div className="lg:flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Today</h2>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                overToday ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {overToday ? <AlertTriangle className="w-3.5 h-3.5" /> : <CircleCheck className="w-3.5 h-3.5" />}
              {overToday ? 'Over limit' : 'On track'}
            </span>
          </div>
          <p className={`mt-3 text-3xl font-bold ${overToday ? 'text-red-600' : 'text-emerald-600'}`}>
            {inr(today)}
            <span className="text-base font-medium text-gray-400"> / {inr(safeDaily)}</span>
          </p>
          <div className="mt-3 h-2 rounded-full bg-gray-100 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${todayPct}%` }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className={`h-full rounded-full bg-gradient-to-r ${overToday ? 'from-red-500 to-pink-500' : 'from-emerald-400 to-teal-500'}`}
            />
          </div>
          <p className="mt-2 text-sm text-gray-500">
            {overToday ? (
              <>You're <span className="font-semibold text-red-600">{inr(today - safeDaily)}</span> over today's safe limit.</>
            ) : (
              <><span className="font-semibold text-gray-800">{inr(safeDaily - today)}</span> left to spend today.</>
            )}
          </p>

          </div>
          <dl className="mt-5 lg:mt-0 lg:w-96 shrink-0 grid grid-cols-2 gap-3">
            <div className={`rounded-xl px-3 py-2.5 ${atRisk ? 'bg-red-50' : 'bg-blue-50'}`}>
              <dt className={`text-xs ${atRisk ? 'text-red-500' : 'text-blue-500'}`}>Money lasts</dt>
              <dd className={`text-base font-bold ${atRisk ? 'text-red-600' : 'text-blue-700'}`}>
                {data.days_until_broke != null ? `${data.days_until_broke} days` : 'No end in sight'}
              </dd>
            </div>
            <div className={`rounded-xl px-3 py-2.5 ${atRisk ? 'bg-red-50' : 'bg-purple-50'}`}>
              <dt className={`text-xs ${atRisk ? 'text-red-500' : 'text-purple-500'}`}>Runs out on</dt>
              <dd className={`text-base font-bold ${atRisk ? 'text-red-600' : 'text-purple-700'}`}>{brokeDate ?? 'Never'}</dd>
            </div>
          </dl>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-semibold text-gray-900 whitespace-nowrap">This week</h2>
            <p className="text-xs text-gray-500">
              Spent <span className="font-semibold text-red-600">{inr(data.week_total_expense)}</span>
              {data.week_total_income > 0 && (
                <>
                  {' '}· Earned <span className="font-semibold text-emerald-600">{inr(data.week_total_income)}</span>
                </>
              )}
            </p>
          </div>

          {/* Day boxes, Sun → Sat: short and wide, just the day and what was spent. */}
          <div className="mt-4 -mx-5 px-5 md:mx-0 md:px-0 flex md:grid md:grid-cols-7 gap-2 sm:gap-3 overflow-x-auto snap-x pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {week.map((d) => (
              <div
                key={d.key}
                className={`snap-start shrink-0 w-[112px] md:w-auto rounded-xl border px-3.5 py-2.5 ${
                  d.today ? 'border-purple-300 bg-purple-50 ring-1 ring-purple-300' : 'border-gray-200/80 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-xs font-semibold ${d.today ? 'text-purple-700' : 'text-gray-500'}`}>{d.day}</span>
                  {d.today && <span className="text-[9px] font-bold uppercase text-purple-600">Today</span>}
                </div>
                <p className={`mt-0.5 text-base font-bold whitespace-nowrap ${d.expense > 0 ? 'text-red-600' : 'text-gray-300'}`}>
                  {d.expense > 0 ? `-${inr(d.expense)}` : '₹0'}
                </p>
                {d.income > 0 && <p className="text-[11px] font-medium text-emerald-600 whitespace-nowrap">+{inr(d.income)}</p>}
              </div>
            ))}
            {week.length === 0 && <p className="col-span-full text-sm text-gray-400">No days of this week fall in the selected period.</p>}
          </div>
        </Card>
      </div>

      {/* Insights */}
      {data.insights.length > 0 && (
        <Card className="p-2 sm:p-3">
          <div className="flex items-center gap-2 px-3 pt-2 pb-1">
            <Activity className="w-4 h-4 text-purple-600" />
            <h2 className="font-semibold text-gray-900">Insights</h2>
          </div>
          <ul className="divide-y divide-gray-100">
            {data.insights.map((insight, idx) => {
              const st = insightStyle[insight.type] ?? insightStyle.info;
              const Icon = st.icon;
              return (
                <motion.li
                  key={idx}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 + idx * 0.05 }}
                  className="flex items-start gap-3 px-3 py-3"
                >
                  <span className={`p-1.5 rounded-lg shrink-0 ${st.dot}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <p className="text-sm text-gray-700 leading-relaxed pt-0.5">{insight.message}</p>
                </motion.li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
