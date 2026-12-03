import { useEffect, useRef, useState } from 'react';
import { useData } from '../context/DataContext';
import { ArrowUpCircle, ArrowDownCircle, Wallet, CreditCard, Banknote, TrendingUp, Search, Filter, ArrowRightLeft, AlertCircle, Sparkles, PiggyBank, Pin, Check, ChevronLeft, ChevronRight, FlaskConical } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { api, errorMessage, toNum, DashboardTx } from '../lib/api';
import { useApi } from '../lib/useApi';
import { TransactionDetail } from '../components/TransactionDetail';
import { CategoryDropdown } from '../components/CategoryDropdown';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';
import { addMoney, formatINR } from '../lib/money';
import { OutboxEntry } from '../lib/outbox';
import { CloudOff, AlertTriangle } from 'lucide-react';

type RowKind = 'ledger' | 'savings' | 'whatif';
type QueuedTx = OutboxEntry & { kind: 'transaction' };

const rowKind = (t: DashboardTx): RowKind => (t.is_whatif ? 'whatif' : t.savings_action ? 'savings' : 'ledger');

export function Dashboard() {
  const { dataVersion, markChanged, refreshBalances, refreshSavings, pendingEntries, pendingTotals } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterMethod, setFilterMethod] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<DashboardTx | null>(null);
  const [selected, setSelected] = useState<DashboardTx | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // New page of results: start the list from the top.
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [page]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterType, filterMethod, filterCategory]);

  const { data: stats } = useApi(() => api.getStats(), [dataVersion]);
  const { data: filters } = useApi(() => api.getFilters(), [dataVersion]);
  const { data: txPage, loading: txLoading, error: txError } = useApi(
    () =>
      api.getDashboardTransactions({
        page,
        search: debouncedSearch || undefined,
        transaction_type: filterType === 'all' ? undefined : filterType,
        money_type: filterMethod === 'all' ? undefined : filterMethod,
        category: filterCategory === 'all' ? undefined : filterCategory,
      }),
    [page, debouncedSearch, filterType, filterMethod, filterCategory, dataVersion],
  );

  const transactions = txPage?.transactions ?? [];
  // Entries saved offline count straight away; the server copy replaces them once synced.
  const queuedTx = pendingEntries.filter((e): e is QueuedTx => e.kind === 'transaction');
  const showQueued = page === 1 && queuedTx.length > 0;
  const totalIncome = addMoney(stats?.total_income, pendingTotals.income);
  const totalExpense = addMoney(stats?.total_expense, pendingTotals.expense);
  const balance = {
    total: addMoney(stats?.balance, pendingTotals.income, -pendingTotals.expense),
    upi: addMoney(stats?.upi_balance, pendingTotals.upi),
    cash: addMoney(stats?.hand_balance, pendingTotals.cash),
  };
  const totalSaved = addMoney(stats?.total_saved, pendingTotals.saved);
  const savingsRate = stats?.savings_rate ?? 0;
  const isHealthy = !!stats?.is_healthy;

  const afterWrite = async () => {
    markChanged();
    await Promise.all([refreshBalances(), refreshSavings()]).catch(() => {});
  };

  const handleTogglePin = async (t: DashboardTx) => {
    try {
      const res = await api.toggleTransactionPin(t.id);
      toast.success(res.is_pinned ? 'Transaction pinned' : 'Transaction unpinned');
      // Keep the open detail card in sync.
      setSelected((s) => (s && s.id === t.id && rowKind(s) === rowKind(t) ? { ...s, is_pinned: res.is_pinned } : s));
      markChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleConfirmWhatIf = async (t: DashboardTx) => {
    try {
      await api.confirmWhatIf(t.id);
      toast.success('Saved as a real transaction');
      await afterWrite();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleDelete = async () => {
    const t = pendingDelete;
    if (!t) return;
    setPendingDelete(null);
    try {
      const kind = rowKind(t);
      if (kind === 'savings') await api.deleteSavingsTransaction(t.id);
      else if (kind === 'whatif') await api.deleteWhatIf(t.id);
      else await api.deleteTransaction(t.id);
      toast.success('Transaction deleted');
      await afterWrite();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="space-y-5 md:space-y-8 -mb-[5rem] md:-mb-6">
      {stats?.whatif && (
        <div className="flex items-start sm:items-center gap-3 px-4 sm:px-5 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          <FlaskConical className="w-5 h-5 shrink-0" />
          What-If mode is on. Numbers include simulated transactions, and new transactions are not saved for real.
        </div>
      )}

      {/* Quick insight strip: one compact row, taps through to Survival */}
      {stats && totalIncome + totalExpense > 0 && (() => {
        const tone = isHealthy
          ? { wrap: 'bg-emerald-50 border-emerald-200', icon: 'bg-emerald-500', title: 'text-emerald-900', chip: 'bg-emerald-100 text-emerald-700', sub: 'text-emerald-800/80', Icon: Sparkles, text: 'Your finances are healthy' }
          : balance.total >= 0
            ? { wrap: 'bg-amber-50 border-amber-200', icon: 'bg-amber-500', title: 'text-amber-900', chip: 'bg-amber-100 text-amber-700', sub: 'text-amber-800/80', Icon: AlertCircle, text: 'Savings rate is low' }
            : { wrap: 'bg-red-50 border-red-200', icon: 'bg-red-500', title: 'text-red-900', chip: 'bg-red-100 text-red-700', sub: 'text-red-800/80', Icon: AlertCircle, text: "You're in the red" };
        const TIcon = tone.Icon;
        return (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <Link
              to="/survival"
              className={`group flex items-center gap-3 px-3 sm:px-4 py-2.5 rounded-2xl border ${tone.wrap} hover:shadow-sm transition-shadow`}
            >
              <span className={`w-8 h-8 shrink-0 rounded-xl ${tone.icon} text-white flex items-center justify-center`}>
                <TIcon className="w-4 h-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 min-w-0">
                  <span className={`text-sm font-semibold truncate ${tone.title}`}>{tone.text}</span>
                  <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${tone.chip}`}>
                    {balance.total >= 0 ? `${savingsRate.toFixed(0)}% saved` : `${formatINR(Math.abs(balance.total))} short`}
                  </span>
                </span>
                {stats.warning_message && (
                  <span className={`block mt-0.5 text-xs truncate ${tone.sub}`}>{stats.warning_message}</span>
                )}
              </span>
              <ChevronRight className="w-5 h-5 shrink-0 text-gray-400 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </motion.div>
        );
      })()}
      
      {/* Summary Cards */}
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        data-tour="summary"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6"
      >
        {/* Total Income */}
        <motion.div variants={item} className="relative rounded-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-500/5 rounded-2xl" />
          <div className="relative h-full p-4 sm:p-6 backdrop-blur-sm bg-white/80 rounded-2xl border border-green-200/50 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="p-2 sm:p-3 bg-green-100 rounded-xl">
                <ArrowUpCircle className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
              </div>
              <TrendingUp className="w-5 h-5 text-green-500" />
            </div>
            <h3 className="text-xs sm:text-sm text-gray-600 mb-1">Total Income</h3>
            <p className="text-xl sm:text-3xl font-bold text-green-600 break-all">{formatINR(totalIncome)}</p>
          </div>
        </motion.div>
        
        {/* Total Expense */}
        <motion.div variants={item} className="relative rounded-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-pink-500/5 rounded-2xl" />
          <div className="relative h-full p-4 sm:p-6 backdrop-blur-sm bg-white/80 rounded-2xl border border-red-200/50 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="p-2 sm:p-3 bg-red-100 rounded-xl">
                <ArrowDownCircle className="w-5 h-5 sm:w-6 sm:h-6 text-red-600" />
              </div>
              <TrendingUp className="w-5 h-5 text-red-500 rotate-180" />
            </div>
            <h3 className="text-xs sm:text-sm text-gray-600 mb-1">Total Expense</h3>
            <p className="text-xl sm:text-3xl font-bold text-red-600 break-all">{formatINR(totalExpense)}</p>
          </div>
        </motion.div>
        
        {/* Net Balance */}
        <motion.div variants={item} className="relative rounded-2xl col-span-2 md:col-span-1">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/5 rounded-2xl" />
          <div className="relative h-full p-4 sm:p-6 backdrop-blur-sm bg-white/80 rounded-2xl border border-purple-200/50 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <div className="p-2 sm:p-3 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl">
                <Wallet className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
              </div>
              <span className={`text-sm font-medium ${balance.total >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {balance.total >= 0 ? '+' : ''}{((balance.total / (totalIncome || 1)) * 100).toFixed(1)}%
              </span>
            </div>
            <h3 className="text-xs sm:text-sm text-gray-600 mb-1">Net Balance</h3>
            <p className={`text-2xl sm:text-3xl font-bold break-all bg-gradient-to-r ${balance.total >= 0 ? 'from-blue-600 to-purple-600' : 'from-red-600 to-pink-600'} bg-clip-text text-transparent`}>
              {formatINR(balance.total)}
            </p>
          </div>
        </motion.div>
        
        {/* UPI & Cash Balance */}
        <motion.div variants={item} className="relative rounded-2xl col-span-2 md:col-span-1">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-blue-500/5 rounded-2xl" />
          <div className="relative h-full p-4 sm:p-6 backdrop-blur-sm bg-white/80 rounded-2xl border border-indigo-200/50 shadow-lg hover:shadow-xl transition-shadow">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-100 rounded-lg">
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                  </div>
                  <span className="text-sm text-gray-600">UPI Cash</span>
                </div>
                <span className="font-bold text-indigo-600">{formatINR(balance.upi)}</span>
              </div>
              <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Banknote className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="text-sm text-gray-600">Hand Cash</span>
                </div>
                <span className="font-bold text-green-600">{formatINR(balance.cash)}</span>
              </div>
              <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
              <Link to="/savings" className="flex items-center justify-between group">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <PiggyBank className="w-4 h-4 text-purple-600" />
                  </div>
                  <span className="text-sm text-gray-600 group-hover:text-purple-700">Savings</span>
                </div>
                <span className="font-bold text-purple-600">{formatINR(totalSaved)}</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.div>
      
      {/* Filters & Search */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-4">
          <div className="flex-1 min-w-0">
            <div className="relative">
              <Search className="absolute z-10 left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-3 lg:flex lg:items-center gap-2">
            <Filter className="hidden lg:block w-5 h-5 text-gray-400" />
            
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="w-full min-w-0 lg:w-auto px-2 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer truncate"
            >
              <option value="all">All Types</option>
              {(filters?.transaction_types ?? []).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value as any)}
              className="w-full min-w-0 lg:w-auto px-2 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer truncate"
            >
              <option value="all">All Methods</option>
              {(filters?.money_types ?? []).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            
            <div className="min-w-0 lg:w-48">
              <CategoryDropdown
                value={filterCategory}
                onChange={setFilterCategory}
                options={filters?.categories ?? []}
                allOption={{ value: 'all', label: 'All Categories' }}
                align="end"
                minListWidth="18rem"
                triggerClassName="min-w-0 px-2 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
      
      {/* Transactions Table */}
      {/* At most one screen tall: shrinks to fit short pages; when longer, the list scrolls inside and the title and pager stay put. */}
      <div className="flex flex-col max-h-[calc(100dvh-9.25rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] md:max-h-[calc(100dvh-6rem)] bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden">
        <div className="shrink-0 px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200/50 bg-gradient-to-r from-blue-50/50 to-purple-50/50">
          <h2 className="font-bold text-lg">Recent Transactions</h2>
          <p className="text-sm text-gray-600">
            {txPage ? `${txPage.total_count} transaction${txPage.total_count !== 1 ? 's' : ''}` : 'Loading…'}
            {queuedTx.length > 0 && <span className="text-amber-700"> · {queuedTx.length} waiting to sync</span>}
          </p>
        </div>

        <div ref={listRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
        {/* Phone: card list */}
        <ul className="md:hidden divide-y divide-gray-200/50">
          {showQueued && queuedTx.slice().reverse().map((e) => <QueuedMobileRow key={e.id} entry={e} />)}
          {transactions.length === 0 ? (
            showQueued ? null : (
            <li className="px-4 py-12 flex flex-col items-center gap-2 text-gray-400 text-center">
              <Wallet className="w-12 h-12" />
              <p>{txError ? txError : txLoading ? 'Loading transactions…' : 'No transactions found'}</p>
            </li>
            )
          ) : (
            transactions.map((transaction) => (
              <MobileTxRow
                key={`${rowKind(transaction)}-${transaction.id}`}
                transaction={transaction}
                onPin={handleTogglePin}
                onConfirm={handleConfirmWhatIf}
                onOpen={setSelected}
              />
            ))
          )}
        </ul>

        {/* Tablet / desktop: table */}
        <div className="hidden md:block">
          <table className="w-full">
            <thead className="sticky top-0 z-10 bg-gray-50/95 backdrop-blur-sm">
              <tr>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-4 lg:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                <th className="px-4 lg:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-4 lg:px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200/50">
              {showQueued && queuedTx.slice().reverse().map((e) => <QueuedTableRow key={e.id} entry={e} />)}
              {transactions.length === 0 ? (
                showQueued ? null : <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <Wallet className="w-12 h-12" />
                      <p>{txError ? txError : txLoading ? 'Loading transactions…' : 'No transactions found'}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                transactions.map((transaction) => {
                  const kind = rowKind(transaction);
                  const type = transaction.transaction_type;
                  const amount = toNum(transaction.amount);
                  return (
                    <motion.tr
                      key={`${kind}-${transaction.id}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      onClick={() => setSelected(transaction)}
                      className={`cursor-pointer hover:bg-purple-50/40 transition-colors ${selected && selected.id === transaction.id && rowKind(selected) === kind ? 'bg-purple-50 shadow-[inset_3px_0_0_#9333ea]' : kind === 'whatif' ? 'bg-amber-50/60' : ''}`}
                    >
                      <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {format(new Date(transaction.date), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-4 lg:px-6 py-4 text-sm text-gray-900">
                        <div className="flex items-center gap-2">
                          {transaction.is_pinned && <Pin className="w-3.5 h-3.5 text-purple-600 fill-current" />}
                          <span>{transaction.description || '—'}</span>
                          {kind === 'whatif' && (
                            <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-200 text-amber-800 rounded-full">WHAT-IF</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                        <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                          {transaction.category}
                        </span>
                      </td>
                      <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {type === 'SWITCH' ? (
                            <>
                              <ArrowRightLeft className="w-4 h-4 text-blue-600" />
                              <span className="text-sm text-gray-600">
                                {transaction.switch_direction === 'UPI_TO_HAND' ? 'UPI → Cash' : 'Cash → UPI'}
                              </span>
                            </>
                          ) : (
                            <>
                              {transaction.money_type === 'UPI CASH' ? (
                                <CreditCard className="w-4 h-4 text-indigo-600" />
                              ) : (
                                <Banknote className="w-4 h-4 text-green-600" />
                              )}
                              <span className="text-sm text-gray-600">
                                {transaction.money_type === 'UPI CASH' ? 'UPI' : 'Cash'}
                              </span>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-right">
                        <span className={`font-bold ${
                          type === 'INCOME' ? 'text-green-600' :
                          type === 'EXPENSE' ? 'text-red-600' :
                          type === 'SAVING' ? 'text-purple-600' :
                          'text-blue-600'
                        }`}>
                          {type === 'INCOME' && '+'}
                          {type === 'EXPENSE' && '-'}
                          {type === 'SWITCH' && '↔'}
                          {type === 'SAVING' && (transaction.savings_action === 'ADD' ? <PiggyBank className="inline w-4 h-4 mr-1" /> : '+')}
                          {formatINR(amount)}
                        </span>
                      </td>
                      <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          {kind === 'whatif' && (
                            <button
                              onClick={() => handleConfirmWhatIf(transaction)}
                              className="p-2 rounded-lg hover:bg-green-100 text-green-600 transition-colors"
                              title="Confirm as a real transaction"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                          {kind === 'ledger' && (
                            <button
                              onClick={() => handleTogglePin(transaction)}
                              className={`p-2 rounded-lg hover:bg-purple-100 transition-colors ${transaction.is_pinned ? 'text-purple-600' : 'text-gray-400'}`}
                              title={transaction.is_pinned ? 'Unpin' : 'Pin'}
                            >
                              <Pin className={`w-4 h-4 ${transaction.is_pinned ? 'fill-current' : ''}`} />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        </div>

        {txPage && txPage.total_pages > 1 && (
          <div className="shrink-0 flex items-center gap-1 md:justify-between px-3 md:px-6 py-2 md:py-3 pr-24 md:pr-6 border-t border-gray-200/50 bg-white/90">
            <button
              onClick={() => setPage((p) => p - 1)}
              disabled={!txPage.has_previous}
              aria-label="Previous page"
              className="flex items-center gap-1 p-2 md:px-3 rounded-lg text-sm font-medium text-gray-700 bg-gray-100 md:bg-transparent hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> <span className="hidden md:inline">Previous</span>
            </button>
            <span className="px-2 text-sm text-gray-600 whitespace-nowrap">
              Page <span className="font-semibold text-gray-900">{txPage.page}</span> of {txPage.total_pages}
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={!txPage.has_next}
              aria-label="Next page"
              className="flex items-center gap-1 p-2 md:px-3 rounded-lg text-sm font-medium text-gray-700 bg-gray-100 md:bg-transparent hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span className="hidden md:inline">Next</span> <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <TransactionDetail
        transaction={selected}
        onClose={() => setSelected(null)}
        onPin={handleTogglePin}
        onConfirm={(t) => {
          setSelected(null);
          handleConfirmWhatIf(t);
        }}
        onDelete={(t) => {
          setSelected(null);
          setPendingDelete(t);
        }}
        onSaved={(t) => {
          setSelected(t);
          toast.success('Transaction updated');
          afterWrite();
        }}
      />

      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete?.savings_action
                ? 'This removes the savings entry and updates the goal amount.'
                : 'Balances will be recalculated. An admin can restore it from the trash.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

const amountColor = (type: string) =>
  type === 'INCOME' ? 'text-green-600' : type === 'EXPENSE' ? 'text-red-600' : type === 'SAVING' ? 'text-purple-600' : 'text-blue-600';

const amountPrefix = (t: DashboardTx) =>
  t.transaction_type === 'INCOME' ? '+' : t.transaction_type === 'EXPENSE' ? '-' : t.transaction_type === 'SWITCH' ? '↔' : t.savings_action === 'ADD' ? '' : '+';

function methodLabel(t: DashboardTx) {
  if (t.transaction_type === 'SWITCH') return t.switch_direction === 'UPI_TO_HAND' ? 'UPI → Cash' : 'Cash → UPI';
  return t.money_type === 'UPI CASH' ? 'UPI' : 'Cash';
}

function MobileTxRow({
  transaction: t,
  onPin,
  onConfirm,
  onOpen,
}: {
  transaction: DashboardTx;
  onPin: (t: DashboardTx) => void;
  onConfirm: (t: DashboardTx) => void;
  onOpen: (t: DashboardTx) => void;
}) {
  const kind = rowKind(t);
  const type = t.transaction_type;
  const MethodIcon = type === 'SWITCH' ? ArrowRightLeft : t.money_type === 'UPI CASH' ? CreditCard : Banknote;
  const TypeIcon = type === 'INCOME' ? ArrowUpCircle : type === 'EXPENSE' ? ArrowDownCircle : type === 'SAVING' ? PiggyBank : ArrowRightLeft;
  const iconBg =
    type === 'INCOME' ? 'bg-green-100 text-green-600' :
    type === 'EXPENSE' ? 'bg-red-100 text-red-600' :
    type === 'SAVING' ? 'bg-purple-100 text-purple-600' :
    'bg-blue-100 text-blue-600';

  return (
    <li
      role="button"
      tabIndex={0}
      onClick={() => onOpen(t)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(t))}
      className={`px-4 py-3 cursor-pointer active:bg-purple-50/60 transition-colors ${kind === 'whatif' ? 'bg-amber-50/60' : ''}`}
    >
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-xl shrink-0 ${iconBg}`}>
          <TypeIcon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          {/* Top line: description left, amount pinned to the right corner */}
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium text-gray-900 text-sm leading-snug truncate min-w-0">
              {t.description || t.category || '—'}
            </p>
            <span className={`ml-auto font-bold text-sm whitespace-nowrap text-right ${amountColor(type)}`}>
              {amountPrefix(t)}{formatINR(toNum(t.amount))}
            </span>
          </div>
          {/* Bottom line: details left, pin / confirm on the right under the amount */}
          <div className="mt-1 flex items-end justify-between gap-2">
            <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-xs text-gray-500 min-w-0">
              <span>{format(new Date(t.date), 'MMM dd, yyyy')}</span>
              <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full">{t.category}</span>
              <span className="inline-flex items-center gap-1">
                <MethodIcon className="w-3.5 h-3.5" /> {methodLabel(t)}
              </span>
              {kind === 'whatif' && (
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-200 text-amber-800 rounded-full">WHAT-IF</span>
              )}
            </div>
            <div className="flex items-center gap-1 -mr-1.5 -mb-1 shrink-0" onClick={(e) => e.stopPropagation()}>
              {kind === 'whatif' && (
                <button
                  onClick={() => onConfirm(t)}
                  className="p-1.5 rounded-lg text-green-600 active:bg-green-100"
                  aria-label="Confirm as a real transaction"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
              {kind === 'ledger' && (
                <button
                  onClick={() => onPin(t)}
                  className={`p-1.5 rounded-lg active:bg-purple-100 ${t.is_pinned ? 'text-purple-600' : 'text-gray-300'}`}
                  aria-label={t.is_pinned ? 'Unpin' : 'Pin'}
                >
                  <Pin className={`w-4 h-4 ${t.is_pinned ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/** Status chip for an entry saved on this device that hasn't reached the server. */
function QueuedChip({ entry }: { entry: QueuedTx }) {
  return entry.status === 'failed' ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-red-100 text-red-700 rounded-full" title={entry.error}>
      <AlertTriangle className="w-3 h-3" /> NOT SYNCED
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-amber-100 text-amber-800 rounded-full">
      <CloudOff className="w-3 h-3" /> {entry.status === 'syncing' ? 'SYNCING' : 'WAITING TO SYNC'}
    </span>
  );
}

const queuedType = (e: QueuedTx) => e.body.transaction_type;
const queuedMethod = (e: QueuedTx) =>
  e.body.transaction_type === 'SWITCH'
    ? e.body.switch_direction === 'UPI_TO_HAND' ? 'UPI → Cash' : 'Cash → UPI'
    : e.body.money_type === 'UPI CASH' ? 'UPI' : 'Cash';
const queuedPrefix = (e: QueuedTx) => (queuedType(e) === 'INCOME' ? '+' : queuedType(e) === 'EXPENSE' ? '-' : '↔');
const queuedCategory = (e: QueuedTx) => (queuedType(e) === 'SWITCH' ? 'Money Transfer' : e.body.category || '—');
const queuedDate = (e: QueuedTx) => format(new Date(`${e.body.date}T00:00:00`), 'MMM dd, yyyy');

function QueuedMobileRow({ entry: e }: { entry: QueuedTx }) {
  const type = queuedType(e);
  const TypeIcon = type === 'INCOME' ? ArrowUpCircle : type === 'EXPENSE' ? ArrowDownCircle : ArrowRightLeft;
  const iconBg = type === 'INCOME' ? 'bg-green-100 text-green-600' : type === 'EXPENSE' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600';
  return (
    <li className={`px-4 py-3 ${e.status === 'failed' ? 'bg-red-50/60' : 'bg-amber-50/40'}`}>
      <div className="flex items-start gap-3">
        <div className={`p-2 rounded-xl shrink-0 ${iconBg} opacity-80`}>
          <TypeIcon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <p className="font-medium text-gray-900 text-sm leading-snug truncate min-w-0">{e.body.description || queuedCategory(e)}</p>
            <span className={`ml-auto font-bold text-sm whitespace-nowrap text-right ${amountColor(type)}`}>
              {queuedPrefix(e)}
              {formatINR(e.body.amount)}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-x-2 gap-y-1 flex-wrap text-xs text-gray-500">
            <span>{queuedDate(e)}</span>
            <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full">{queuedCategory(e)}</span>
            <span>{queuedMethod(e)}</span>
            <QueuedChip entry={e} />
          </div>
          {e.status === 'failed' && <p className="mt-1 text-xs text-red-600">{e.error} Open the sync badge at the top to retry or discard.</p>}
        </div>
      </div>
    </li>
  );
}

function QueuedTableRow({ entry: e }: { entry: QueuedTx }) {
  const type = queuedType(e);
  return (
    <tr className={e.status === 'failed' ? 'bg-red-50/60' : 'bg-amber-50/40'} title={e.error}>
      <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-600">{queuedDate(e)}</td>
      <td className="px-4 lg:px-6 py-4 text-sm text-gray-900">
        <div className="flex items-center gap-2 flex-wrap">
          <span>{e.body.description || '—'}</span>
          <QueuedChip entry={e} />
        </div>
      </td>
      <td className="px-4 lg:px-6 py-4 whitespace-nowrap">
        <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">{queuedCategory(e)}</span>
      </td>
      <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-sm text-gray-600">{queuedMethod(e)}</td>
      <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-right">
        <span className={`font-bold ${amountColor(type)}`}>
          {queuedPrefix(e)}
          {formatINR(e.body.amount)}
        </span>
      </td>
      <td className="px-4 lg:px-6 py-4 whitespace-nowrap text-right text-xs text-gray-400">{e.status === 'failed' ? 'Failed' : 'Pending'}</td>
    </tr>
  );
}
