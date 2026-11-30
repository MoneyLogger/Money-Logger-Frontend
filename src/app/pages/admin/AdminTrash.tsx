import { useMemo, useState } from 'react';
import { Search, X, RotateCcw, Receipt, Target, StickyNote, Vault, PiggyBank, Trash2, ShieldAlert, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { api, errorMessage, ApiError, TrashItem, TrashModelType } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { AdminCard, PageIntro } from '../../components/admin/AdminUI';

const types: Record<TrashModelType, { label: string; icon: typeof Receipt; tint: string }> = {
  transaction: { label: 'Transactions', icon: Receipt, tint: 'bg-blue-50 text-blue-600' },
  budget: { label: 'Budgets', icon: Target, tint: 'bg-pink-50 text-pink-600' },
  note: { label: 'Notes', icon: StickyNote, tint: 'bg-amber-50 text-amber-600' },
  saving_goal: { label: 'Savings goals', icon: Vault, tint: 'bg-purple-50 text-purple-600' },
  saving_transaction: { label: 'Savings entries', icon: PiggyBank, tint: 'bg-emerald-50 text-emerald-600' },
};

type Tab = 'all' | TrashModelType;

export function AdminTrash() {
  const [version, setVersion] = useState(0);
  const { data, error, loading } = useApi(() => api.getTrash(), [version]);
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const [restoring, setRestoring] = useState<string | null>(null);

  const items = data?.items ?? [];
  const forbidden = error && /superuser|denied|403/i.test(error);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const i of items) c[i.model_type] = (c[i.model_type] ?? 0) + 1;
    return c;
  }, [items]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((i) => tab === 'all' || i.model_type === tab)
      .filter((i) => !q || i.display.toLowerCase().includes(q) || (i.user_email ?? '').toLowerCase().includes(q));
  }, [items, tab, query]);

  const restore = async (item: TrashItem) => {
    const key = `${item.model_type}-${item.id}`;
    setRestoring(key);
    try {
      await api.restoreTrash(item.model_type, item.id);
      toast.success('Item restored');
      setVersion((v) => v + 1);
    } catch (err) {
      toast.error(err instanceof ApiError && err.status === 403 ? 'Only superusers can restore items.' : errorMessage(err));
    } finally {
      setRestoring(null);
    }
  };

  const tabs: Tab[] = ['all', ...(Object.keys(types) as TrashModelType[])];

  return (
    <div>
      <PageIntro title="Trash" subtitle="Items users deleted. Restoring puts them back in the user's account.">
        <button
          onClick={() => setVersion((v) => v + 1)}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium bg-white border border-gray-200 text-gray-700 hover:border-purple-300 hover:text-purple-700"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">Refresh</span>
        </button>
      </PageIntro>

      {forbidden ? (
        <AdminCard className="py-14 px-6 flex flex-col items-center text-center">
          <div className="p-3 rounded-2xl bg-amber-50 text-amber-600 mb-3">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <p className="font-semibold text-gray-900">Superuser access required</p>
          <p className="text-sm text-gray-500 mt-1 max-w-sm">Your account can open the admin panel, but only superusers can see and restore deleted items.</p>
        </AdminCard>
      ) : (
        <>
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
            <div className="flex gap-1 p-1 rounded-xl bg-white/90 border border-gray-200/70 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {tabs.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    tab === t ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {t === 'all' ? 'All' : types[t].label}
                  <span className={`text-xs ${tab === t ? 'text-white/80' : 'text-gray-400'}`}>{counts[t] ?? 0}</span>
                </button>
              ))}
            </div>
            <div className="relative lg:ml-auto lg:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search item or user email"
                className="w-full pl-9 pr-9 py-2.5 text-sm bg-white/90 border border-gray-200/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/40"
              />
              {query && (
                <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700" aria-label="Clear search">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <AdminCard className="overflow-hidden">
            {error ? (
              <p className="py-14 text-center text-sm text-red-600">{error}</p>
            ) : !data ? (
              <div className="py-14 flex justify-center text-gray-400">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : rows.length === 0 ? (
              <div className="py-16 flex flex-col items-center text-center text-gray-500">
                <Trash2 className="w-10 h-10 text-gray-300 mb-3" />
                <p className="font-medium text-gray-700">{items.length === 0 ? 'Trash is empty' : 'Nothing matches'}</p>
                <p className="text-sm">{items.length === 0 ? 'Deleted items from every user show up here.' : 'Try another tab or search.'}</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {rows.map((item) => {
                  const t = types[item.model_type];
                  const Icon = t?.icon ?? Trash2;
                  const key = `${item.model_type}-${item.id}`;
                  return (
                    <li key={key} className="flex items-center gap-3 px-4 sm:px-6 py-3 hover:bg-purple-50/30">
                      <div className={`p-2 rounded-xl shrink-0 ${t?.tint ?? 'bg-gray-100 text-gray-600'}`}>
                        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.display}</p>
                        <p className="text-xs text-gray-500 truncate">
                          <span className="hidden sm:inline">{t?.label.replace(/s$/, '') ?? item.model_type} · </span>
                          {item.user_email || `User #${item.user_id}`}
                        </p>
                      </div>
                      <button
                        onClick={() => restore(item)}
                        disabled={restoring === key}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 disabled:opacity-60"
                      >
                        {restoring === key ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                        <span className="hidden sm:inline">Restore</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </AdminCard>
        </>
      )}
    </div>
  );
}
