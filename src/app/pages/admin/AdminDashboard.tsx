import { Link } from 'react-router';
import { motion } from 'motion/react';
import { formatDistanceToNowStrict } from 'date-fns';
import {
  Users, Activity, Receipt, Wallet, ArrowUpRight, ArrowDownRight, Trash2, AlertTriangle, ChevronRight, UserPlus, PiggyBank,
  ArrowDownCircle, ArrowUpCircle, ArrowRightLeft, ArrowUpFromLine, Ban, Loader2, RefreshCw,
} from 'lucide-react';
import { AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api, AdminKpi, AdminOverview, AdminHealth } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { chartMargin, gridProps, xAxisProps, yAxisProps, tooltipProps } from '../../lib/chart';
import { ChartLegend, useHiddenSeries } from '../../components/ChartLegend';
import { AdminCard, CardHeader, PageIntro, Avatar, healthStyles } from '../../components/admin/AdminUI';
import { formatINR } from '../../lib/money';

type KpiKey = keyof AdminOverview['kpis'];

const kpiMeta: Record<KpiKey, { label: string; icon: typeof Users; tint: string; stroke: string; inr?: boolean; seriesKey: 'signups' | 'active' | 'transactions' | 'money' }> = {
  total_users: { label: 'Total users', icon: Users, tint: 'bg-blue-50 text-blue-600', stroke: '#3b82f6', seriesKey: 'signups' },
  active_users: { label: 'Active (30 days)', icon: Activity, tint: 'bg-emerald-50 text-emerald-600', stroke: '#10b981', seriesKey: 'active' },
  transactions: { label: 'Transactions', icon: Receipt, tint: 'bg-purple-50 text-purple-600', stroke: '#8b5cf6', seriesKey: 'transactions' },
  money_tracked: { label: 'Money tracked', icon: Wallet, tint: 'bg-amber-50 text-amber-600', stroke: '#f59e0b', inr: true, seriesKey: 'money' },
};

const activityStyle = {
  income: { icon: ArrowUpCircle, tint: 'bg-emerald-50 text-emerald-600' },
  expense: { icon: ArrowDownCircle, tint: 'bg-red-50 text-red-600' },
  transfer: { icon: ArrowRightLeft, tint: 'bg-blue-50 text-blue-600' },
  saving: { icon: PiggyBank, tint: 'bg-purple-50 text-purple-600' },
  withdraw: { icon: ArrowUpFromLine, tint: 'bg-rose-50 text-rose-600' },
  signup: { icon: UserPlus, tint: 'bg-sky-50 text-sky-600' },
} as const;

function KpiCard({ k, kpi, trend, index }: { k: KpiKey; kpi: AdminKpi; trend: number[]; index: number }) {
  const meta = kpiMeta[k];
  const Icon = meta.icon;
  const up = kpi.change >= 0;
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
      <AdminCard className="h-full p-4 sm:p-5 overflow-hidden">
        <div className="flex items-center justify-between gap-2">
          <div className={`p-2 rounded-xl ${meta.tint}`}>
            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${up ? 'text-emerald-600' : 'text-red-600'}`} title="vs previous 30 days">
            {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {Math.abs(kpi.change)}%
          </span>
        </div>
        <p className="mt-3 text-xs sm:text-sm text-gray-500">{meta.label}</p>
        <p className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          {meta.inr ? formatINR(kpi.value) : kpi.value.toLocaleString('en-IN')}
        </p>
        <div className="h-10 -mx-1 mt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend.map((v, i) => ({ i, v }))} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={`spark-${k}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={meta.stroke} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={meta.stroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <YAxis hide domain={['dataMin', 'dataMax']} />
              <Area type="monotone" dataKey="v" stroke={meta.stroke} strokeWidth={2} fill={`url(#spark-${k})`} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </AdminCard>
    </motion.div>
  );
}

export function AdminDashboard() {
  const { data, error, loading, reload } = useApi(() => api.getAdminOverview(), []);
  const series = useHiddenSeries();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  if (!data) {
    return (
      <div className="py-24 flex flex-col items-center text-gray-500">
        {error ? (
          <>
            <p className="text-red-600">{error}</p>
            <button onClick={reload} className="mt-3 text-sm font-medium text-purple-600">
              Try again
            </button>
          </>
        ) : (
          <Loader2 className="w-6 h-6 animate-spin" />
        )}
      </div>
    );
  }

  const healthOrder: AdminHealth[] = ['healthy', 'caution', 'at_risk', 'none'];
  const healthData = healthOrder
    .map((h) => ({ key: h, name: healthStyles[h].label, value: data.health[h], color: healthStyles[h].color }))
    .filter((h) => h.value > 0);
  const totalHealth = healthData.reduce((s, h) => s + h.value, 0);

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageIntro title="Overview" subtitle={`Platform health at a glance · ${today}`}>
        <button
          onClick={reload}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium bg-white border border-gray-200 text-gray-700 hover:border-purple-300 hover:text-purple-700"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">Refresh</span>
        </button>
      </PageIntro>

      {/* KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {(Object.keys(kpiMeta) as KpiKey[]).map((k, i) => (
          <KpiCard key={k} k={k} kpi={data.kpis[k]} trend={data.series.map((s) => s[kpiMeta[k].seriesKey])} index={i} />
        ))}
      </div>

      {/* Growth + health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        <AdminCard className="lg:col-span-2 pb-4">
          <CardHeader
            title="User growth"
            subtitle="Active users and new signups per month"
            action={
              <ChartLegend
                className="justify-end -mr-2"
                hidden={series.hidden}
                onToggle={series.toggle}
                items={[
                  { key: 'active', label: 'Active users', color: '#8b5cf6', hasData: data.series.some((s) => s.active > 0) },
                  { key: 'signups', label: 'New signups', color: '#3b82f6', hasData: data.series.some((s) => s.signups > 0) },
                ]}
              />
            }
          />
          <div className="h-64 sm:h-72 px-2 sm:px-4 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.series} margin={chartMargin}>
                <defs>
                  <linearGradient id="gActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gSignups" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="month" {...xAxisProps} />
                <YAxis {...yAxisProps} tickFormatter={(v: number) => v.toLocaleString('en-IN')} width={40} allowDecimals={false} />
                <Tooltip {...tooltipProps} formatter={(v: number) => v.toLocaleString('en-IN')} cursor={{ stroke: '#c4b5fd' }} />
                <Area hide={series.isHidden('active')} type="monotone" dataKey="active" name="Active users" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#gActive)" dot={false} activeDot={{ r: 5 }} />
                <Area hide={series.isHidden('signups')} type="monotone" dataKey="signups" name="New signups" stroke="#3b82f6" strokeWidth={2.5} fill="url(#gSignups)" dot={false} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </AdminCard>

        <AdminCard className="pb-5">
          <CardHeader title="Financial health" subtitle="Users by savings and balance" />
          <div className="relative h-48 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={healthData.length ? healthData : [{ name: 'None', value: 1, color: '#e5e7eb' }]}
                  dataKey="value"
                  innerRadius="64%"
                  outerRadius="92%"
                  paddingAngle={healthData.length > 1 ? 2 : 0}
                  stroke="none"
                >
                  {(healthData.length ? healthData : [{ color: '#e5e7eb' }]).map((h, i) => (
                    <Cell key={i} fill={h.color} />
                  ))}
                </Pie>
                {healthData.length > 0 && <Tooltip {...tooltipProps} formatter={(v: number) => `${v.toLocaleString('en-IN')} users`} />}
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-gray-900">{totalHealth.toLocaleString('en-IN')}</span>
              <span className="text-xs text-gray-500">users</span>
            </div>
          </div>
          <ul className="px-4 sm:px-6 mt-3 space-y-2.5">
            {healthOrder.map((h) => (
              <li key={h} className="flex items-center gap-3 text-sm">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: healthStyles[h].color }} />
                <span className="text-gray-700 flex-1">{healthStyles[h].label}</span>
                <span className="font-semibold text-gray-900">{data.health[h].toLocaleString('en-IN')}</span>
                <span className="w-10 text-right text-xs text-gray-400">{totalHealth ? Math.round((data.health[h] / totalHealth) * 100) : 0}%</span>
              </li>
            ))}
          </ul>
          <p className="px-4 sm:px-6 mt-3 text-[11px] text-gray-400">Healthy: saving over 20% with a positive balance. At risk: balance below zero.</p>
        </AdminCard>
      </div>

      {/* Attention + lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        <AdminCard className="pb-2">
          <CardHeader title="Needs attention" />
          <div className="p-3 sm:p-4 space-y-2">
            {[
              { to: '/admin/trash', icon: Trash2, tint: 'bg-gray-100 text-gray-600', title: 'Deleted items in trash', sub: 'Restore anything deleted by mistake', value: data.attention.trash_items, valueTint: 'text-gray-900' },
              { to: '/admin/users?filter=at_risk', icon: AlertTriangle, tint: 'bg-red-50 text-red-600', title: 'Users at risk', sub: 'Spending more than they earn', value: data.attention.at_risk_users, valueTint: 'text-red-600' },
              { to: '/admin/users?filter=suspended', icon: Ban, tint: 'bg-amber-50 text-amber-600', title: 'Suspended accounts', sub: 'Cannot sign in', value: data.attention.suspended_users, valueTint: 'text-amber-600' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.to} to={item.to} className="flex items-center gap-3 p-3 rounded-xl border border-gray-200/80 hover:border-purple-300 hover:bg-purple-50/40 transition-colors">
                  <div className={`p-2 rounded-xl ${item.tint}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900">{item.title}</p>
                    <p className="text-xs text-gray-500 truncate">{item.sub}</p>
                  </div>
                  <span className={`text-lg font-bold ${item.valueTint}`}>{item.value}</span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </Link>
              );
            })}
          </div>
        </AdminCard>

        <AdminCard className="pb-2">
          <CardHeader
            title="Newest users"
            action={
              <Link to="/admin/users" className="text-xs sm:text-sm font-medium text-purple-600 hover:text-purple-700 whitespace-nowrap">
                View all
              </Link>
            }
          />
          {data.newest_users.length === 0 ? (
            <p className="px-6 py-8 text-sm text-gray-400">No users yet.</p>
          ) : (
            <ul className="px-2 sm:px-3 py-2">
              {data.newest_users.map((u) => (
                <li key={u.id} className="flex items-center gap-3 px-2 py-2.5 rounded-xl hover:bg-gray-50">
                  <Avatar name={u.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate">{u.name}</p>
                    <p className="text-xs text-gray-500 truncate">{u.email || `@${u.username}`}</p>
                  </div>
                  <span className={`hidden sm:inline-flex px-2 py-0.5 rounded-full border text-[11px] font-medium ${healthStyles[u.health].chip}`}>
                    {healthStyles[u.health].label}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard className="pb-2 md:col-span-2 xl:col-span-1">
          <CardHeader title="Recent activity" subtitle="Across all users" />
          {data.recent_activity.length === 0 ? (
            <p className="px-6 py-8 text-sm text-gray-400">Nothing yet.</p>
          ) : (
            <ul className="px-2 sm:px-3 py-2">
              {data.recent_activity.map((a, i) => {
                const st = activityStyle[a.kind] ?? activityStyle.expense;
                const Icon = st.icon;
                return (
                  <li key={i} className="flex items-center gap-3 px-2 py-2.5">
                    <div className={`p-2 rounded-xl shrink-0 ${st.tint}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <p className="min-w-0 flex-1 text-sm text-gray-700 leading-snug">
                      <span className="font-medium text-gray-900">{a.user}</span> {a.text}
                      {a.amount != null && <span className="font-semibold text-gray-900"> · {formatINR(a.amount)}</span>}
                    </p>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{formatDistanceToNowStrict(new Date(a.at), { addSuffix: true })}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
