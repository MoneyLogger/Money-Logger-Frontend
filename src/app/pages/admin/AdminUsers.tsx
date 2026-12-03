import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Search, X, MoreHorizontal, Mail, Ban, CircleCheck, ArrowUpDown, Users as UsersIcon, ChevronLeft, ChevronRight, Loader2, ShieldCheck, ShieldOff, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { format, formatDistanceToNowStrict } from 'date-fns';
import { api, errorMessage, AdminUserRow, AdminUserFilter, AdminUserSort } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useAuth } from '../../context/AuthContext';
import { AdminCard, PageIntro, Avatar, healthStyles } from '../../components/admin/AdminUI';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../../components/ui/alert-dialog';
import { formatINR } from '../../lib/money';

const filters: { key: AdminUserFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'at_risk', label: 'At risk' },
  { key: 'suspended', label: 'Suspended' },
  { key: 'admins', label: 'Admins' },
];

const sorts: { key: AdminUserSort; label: string }[] = [
  { key: 'joined', label: 'Newest' },
  { key: 'last_active', label: 'Recently active' },
  { key: 'name', label: 'Name' },
  { key: 'balance', label: 'Balance' },
  { key: 'savings_rate', label: 'Savings rate (low first)' },
];

const inr = (n: number) => formatINR(n);
const ago = (iso: string | null) => (iso ? formatDistanceToNowStrict(new Date(iso), { addSuffix: true }) : 'Never');

function HealthBar({ user }: { user: AdminUserRow }) {
  const st = healthStyles[user.health];
  const width = user.health === 'none' ? 0 : Math.max(4, Math.min(100, user.savings_rate));
  return (
    <div className="flex items-center gap-2 min-w-[120px]" title={`${st.label} · saves ${user.savings_rate}% of income`}>
      <div className="h-1.5 flex-1 rounded-full bg-gray-100 overflow-hidden">
        <div className={`h-full rounded-full ${st.bar}`} style={{ width: `${width}%` }} />
      </div>
      <span className={`w-11 text-right text-xs font-semibold ${user.savings_rate < 0 ? 'text-red-600' : 'text-gray-700'}`}>
        {user.health === 'none' ? '—' : `${Math.round(user.savings_rate)}%`}
      </span>
    </div>
  );
}

function StatusChip({ user }: { user: AdminUserRow }) {
  if (!user.is_active)
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400" /> Suspended
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Active
    </span>
  );
}

function NameCell({ user }: { user: AdminUserRow }) {
  return (
    <div className="min-w-0">
      <p className="font-medium text-gray-900 truncate flex items-center gap-1.5">
        {user.name}
        {user.is_admin && <ShieldCheck className="w-3.5 h-3.5 text-purple-600 shrink-0" aria-label="Admin" />}
      </p>
      <p className="text-xs text-gray-500 truncate">{user.email || `@${user.username}`}</p>
    </div>
  );
}

export function AdminUsers() {
  const { user: me } = useAuth();
  const [params, setParams] = useSearchParams();
  const filter = (filters.find((f) => f.key === params.get('filter'))?.key ?? 'all') as AdminUserFilter;
  const [sort, setSort] = useState<AdminUserSort>('joined');
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pending, setPending] = useState<AdminUserRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AdminUserRow | null>(null);
  const [roleChange, setRoleChange] = useState<AdminUserRow | null>(null);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => setPage(1), [filter, sort, search]);

  const { data, error, loading, reload } = useApi(
    () => api.getAdminUsers({ filter, sort, search: search || undefined, page, page_size: 20 }),
    [filter, sort, search, page],
  );

  const changeFilter = (f: AdminUserFilter) => setParams(f === 'all' ? {} : { filter: f }, { replace: true });

  const confirmStatus = async () => {
    const u = pending;
    if (!u) return;
    setSaving(true);
    try {
      const res = await api.setAdminUserStatus(u.id, !u.is_active);
      toast.success(res.message);
      setPending(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmRole = async () => {
    const u = roleChange;
    if (!u) return;
    setSaving(true);
    try {
      const res = await api.setAdminUserRole(u.id, !u.is_admin);
      toast.success(res.message);
      setRoleChange(null);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    const u = deleting;
    if (!u || confirmText.trim() !== u.username) return;
    setSaving(true);
    try {
      const res = await api.deleteAdminUser(u.id);
      toast.success(res.message);
      setDeleting(null);
      setConfirmText('');
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const RowMenu = ({ user }: { user: AdminUserRow }) => {
    const isMe = user.id === me?.id;
    // Admin accounts can't be suspended or deleted here; remove their admin access first.
    const locked = user.is_admin || isMe;
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100" aria-label={`Actions for ${user.name}`}>
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 bg-white">
          {user.email && (
            <DropdownMenuItem asChild>
              <Link
                to={`/admin/emails/new?${new URLSearchParams({ to: String(user.id), name: user.name || user.username, email: user.email })}`}
              >
                <Mail className="w-4 h-4 mr-2" /> Send email
              </Link>
            </DropdownMenuItem>
          )}
          {!locked && (
            <>
              {user.email && <DropdownMenuSeparator />}
              <DropdownMenuItem onClick={() => setPending(user)} className={user.is_active ? 'text-red-600' : 'text-emerald-700'}>
                {user.is_active ? <Ban className="w-4 h-4 mr-2" /> : <CircleCheck className="w-4 h-4 mr-2" />}
                {user.is_active ? 'Suspend account' : 'Reactivate account'}
              </DropdownMenuItem>
              {!user.is_active && (
                <DropdownMenuItem
                  onClick={() => {
                    setConfirmText('');
                    setDeleting(user);
                  }}
                  className="text-red-600"
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Delete permanently
                </DropdownMenuItem>
              )}
            </>
          )}
          {!isMe && (user.is_admin || user.is_active) && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setRoleChange(user)} className={user.is_admin ? 'text-amber-700' : 'text-purple-700'}>
                {user.is_admin ? <ShieldOff className="w-4 h-4 mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                {user.is_admin ? 'Remove admin access' : 'Make admin'}
              </DropdownMenuItem>
            </>
          )}
          {isMe && <p className="px-2 py-1.5 text-xs text-gray-400">This is you. Another admin can change your access.</p>}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const rows = data?.results ?? [];

  return (
    <div>
      <PageIntro title="Users" subtitle={data ? `${data.counts.all.toLocaleString('en-IN')} registered accounts` : 'Loading…'}>
        <Link
          to="/admin/users/new"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow"
        >
          <UserPlus className="w-4 h-4" /> <span className="hidden sm:inline">Create user</span><span className="sm:hidden">New</span>
        </Link>
      </PageIntro>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <div className="flex gap-1 p-1 rounded-xl bg-white/90 border border-gray-200/70 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => changeFilter(f.key)}
              className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filter === f.key ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {f.label}
              {data && <span className={`text-xs ${filter === f.key ? 'text-white/80' : 'text-gray-400'}`}>{data.counts[f.key]}</span>}
            </button>
          ))}
        </div>
        <div className="flex gap-2 lg:ml-auto">
          <div className="relative flex-1 lg:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search users"
              className="w-full pl-9 pr-9 py-2.5 text-sm bg-white/90 border border-gray-200/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/40"
            />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700" aria-label="Clear search">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="relative">
            <ArrowUpDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as AdminUserSort)}
              className="h-full pl-9 pr-3 py-2.5 text-sm bg-white/90 border border-gray-200/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/40 cursor-pointer"
              aria-label="Sort users"
            >
              {sorts.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error ? (
        <AdminCard className="py-14 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={reload} className="mt-2 text-sm font-medium text-purple-600">
            Try again
          </button>
        </AdminCard>
      ) : !data ? (
        <AdminCard className="py-16 flex justify-center text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin" />
        </AdminCard>
      ) : rows.length === 0 ? (
        <AdminCard className="py-16 flex flex-col items-center text-center text-gray-500">
          <UsersIcon className="w-10 h-10 text-gray-300 mb-3" />
          <p className="font-medium text-gray-700">No users match</p>
          <p className="text-sm">Try another filter or search term.</p>
        </AdminCard>
      ) : (
        <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          {/* Phone: cards */}
          <ul className="md:hidden space-y-3">
            {rows.map((u) => (
              <li key={u.id}>
                <AdminCard className="p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={u.name} />
                    <div className="min-w-0 flex-1">
                      <NameCell user={u} />
                    </div>
                    <RowMenu user={u} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-3 text-xs">
                    <div>
                      <p className="text-gray-500">Balance</p>
                      <p className={`font-semibold text-sm ${u.balance < 0 ? 'text-red-600' : 'text-gray-900'}`}>{inr(u.balance)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Savings</p>
                      <p className="font-semibold text-purple-600 text-sm">{inr(u.savings)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Joined</p>
                      <p className="font-semibold text-gray-900 text-sm">{u.date_joined ? format(new Date(u.date_joined), 'MMM d, yy') : '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-100">
                    <StatusChip user={u} />
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${healthStyles[u.health].chip}`}>{healthStyles[u.health].label}</span>
                    <div className="ml-auto w-28">
                      <HealthBar user={u} />
                    </div>
                  </div>
                </AdminCard>
              </li>
            ))}
          </ul>

          {/* Tablet / desktop: table */}
          <AdminCard className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-medium text-gray-500 uppercase tracking-wide border-b border-gray-100 bg-gray-50/60">
                    <th className="px-4 lg:px-6 py-3">User</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Health · saves</th>
                    <th className="px-3 py-3 text-right">Balance</th>
                    <th className="hidden lg:table-cell px-3 py-3 text-right">Savings</th>
                    <th className="hidden xl:table-cell px-3 py-3 text-right">Transactions</th>
                    <th className="hidden lg:table-cell px-3 py-3">Joined</th>
                    <th className="hidden xl:table-cell px-3 py-3">Last active</th>
                    <th className="px-3 py-3 w-12" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((u) => (
                    <tr key={u.id} className={`hover:bg-purple-50/30 ${!u.is_active ? 'opacity-70' : ''}`}>
                      <td className="px-4 lg:px-6 py-3">
                        <div className="flex items-center gap-3 min-w-0 max-w-[260px]">
                          <Avatar name={u.name} size="sm" />
                          <NameCell user={u} />
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <StatusChip user={u} />
                      </td>
                      <td className="px-3 py-3">
                        <HealthBar user={u} />
                      </td>
                      <td className={`px-3 py-3 text-right font-medium whitespace-nowrap ${u.balance < 0 ? 'text-red-600' : 'text-gray-900'}`}>{inr(u.balance)}</td>
                      <td className="hidden lg:table-cell px-3 py-3 text-right font-medium text-purple-600 whitespace-nowrap">{inr(u.savings)}</td>
                      <td className="hidden xl:table-cell px-3 py-3 text-right text-gray-700">{u.transactions.toLocaleString('en-IN')}</td>
                      <td className="hidden lg:table-cell px-3 py-3 text-gray-500 whitespace-nowrap">{u.date_joined ? format(new Date(u.date_joined), 'MMM d, yyyy') : '—'}</td>
                      <td className="hidden xl:table-cell px-3 py-3 text-gray-500 whitespace-nowrap">{ago(u.last_active)}</td>
                      <td className="px-3 py-3 text-right">
                        <RowMenu user={u} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminCard>

          {/* Pagination */}
          <div className="mt-3 flex items-center justify-between gap-3 text-sm">
            <span className="text-gray-500">
              {data.total_count.toLocaleString('en-IN')} user{data.total_count === 1 ? '' : 's'}
            </span>
            {data.total_pages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => p - 1)}
                  disabled={!data.has_previous}
                  className="p-2 rounded-lg bg-white border border-gray-200 text-gray-700 disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 text-gray-600 whitespace-nowrap">
                  Page <span className="font-semibold text-gray-900">{data.page}</span> of {data.total_pages}
                </span>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!data.has_next}
                  className="p-2 rounded-lg bg-white border border-gray-200 text-gray-700 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && !saving && setDeleting(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name} permanently?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm text-gray-600">
                <p>
                  This removes the account <span className="font-semibold text-gray-900">and all its data</span>: transactions, budgets,
                  savings goals and notes. It can’t be undone.
                </p>
                <label className="block">
                  <span className="text-xs text-gray-500">
                    Type <span className="font-mono font-semibold text-gray-800">{deleting?.username}</span> to confirm
                  </span>
                  <input
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    autoFocus
                    className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-400"
                  />
                </label>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={saving || confirmText.trim() !== deleting?.username}
              className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
            >
              {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              Delete forever
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!roleChange} onOpenChange={(o) => !o && !saving && setRoleChange(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>{roleChange?.is_admin ? `Remove admin access from ${roleChange?.name}?` : `Make ${roleChange?.name} an admin?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {roleChange?.is_admin
                ? 'They keep their account and data but can no longer open the admin panel.'
                : 'They get full superuser access: they can see every user, suspend and delete accounts, restore trash, create users and make other admins. Only give this to people you trust.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmRole();
              }}
              disabled={saving}
              className={roleChange?.is_admin ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-purple-600 hover:bg-purple-700 text-white'}
            >
              {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              {roleChange?.is_admin ? 'Remove admin access' : 'Make admin'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!pending} onOpenChange={(o) => !o && !saving && setPending(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>{pending?.is_active ? `Suspend ${pending?.name}?` : `Reactivate ${pending?.name}?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.is_active
                ? 'They lose access right away and can’t log in until you reactivate the account. Their data is kept.'
                : 'They will be able to log in again with their existing password.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmStatus();
              }}
              disabled={saving}
              className={pending?.is_active ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}
            >
              {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              {pending?.is_active ? 'Suspend' : 'Reactivate'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
