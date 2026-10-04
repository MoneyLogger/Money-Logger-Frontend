import { useEffect, useState } from 'react';
import { useData } from '../context/DataContext';
import { ArrowUpCircle, ArrowDownCircle, Wallet, CreditCard, Banknote, TrendingUp, Search, Filter, ArrowRightLeft, AlertCircle, Sparkles, PiggyBank, Pin, Trash2, Check, ChevronLeft, ChevronRight, FlaskConical } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { api, errorMessage, toNum, DashboardTx } from '../lib/api';
import { useApi } from '../lib/useApi';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';

type RowKind = 'ledger' | 'savings' | 'whatif';

const rowKind = (t: DashboardTx): RowKind => (t.is_whatif ? 'whatif' : t.savings_action ? 'savings' : 'ledger');

export function Dashboard() {
  const { dataVersion, markChanged, refreshBalances, refreshSavings } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterMethod, setFilterMethod] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [page, setPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<DashboardTx | null>(null);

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
  const totalIncome = toNum(stats?.total_income);
  const totalExpense = toNum(stats?.total_expense);
  const balance = {
    total: toNum(stats?.balance),
    upi: stats?.upi_balance ?? 0,
    cash: stats?.hand_balance ?? 0,
  };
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
    <div className="space-y-8 pb-20 md:pb-8">
      {stats?.whatif && (
        <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          <FlaskConical className="w-5 h-5" />
          What-If mode is on. Numbers include simulated transactions, and new transactions are not saved for real.
        </div>
      )}

      {/* Quick Insight Banner */}
      {stats && totalIncome + totalExpense > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`relative overflow-hidden rounded-2xl ${
            isHealthy 
              ? 'bg-gradient-to-r from-green-500 to-emerald-500' 
              : balance.total >= 0 
                ? 'bg-gradient-to-r from-yellow-500 to-orange-500'
                : 'bg-gradient-to-r from-red-500 to-pink-500'
          }`}
        >
          <div className="px-6 py-4 text-white flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              {isHealthy ? (
                <Sparkles className="w-6 h-6" />
              ) : (
                <AlertCircle className="w-6 h-6" />
              )}
              <div>
                <p className="font-bold text-lg">
                  {isHealthy 
                    ? '🎉 Great job! Your finances are healthy!' 
                    : balance.total >= 0
                      ? '⚠️ Watch your spending - savings rate is low'
                      : '🚨 Alert: You\'re in the red!'}
                </p>
                <p className="text-sm text-white/80">
                  {isHealthy 
                    ? `Savings rate: ${savingsRate.toFixed(1)}% • Keep it up!`
                    : balance.total >= 0
                      ? `Savings rate: ${savingsRate.toFixed(1)}% • Try to save at least 20%`
                      : `Current balance: ₹${balance.total.toLocaleString()} • Take action now`}
                </p>
                {stats.warning_message && (
                  <p className="text-sm text-white mt-1">{stats.warning_message}</p>
                )}
              </div>
            </div>
            <Link
              to="/survival"
              className="px-4 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-xl text-sm font-medium transition-all"
            >
              View Survival Dashboard →
            </Link>
          </div>
        </motion.div>
      )}
      
      {/* Summary Cards */}
      <motion.div 
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {/* Total Income */}
        <motion.div variants={item} className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-500/5 rounded-2xl" />
          <div className="relative p-6 backdrop-blur-sm bg-white/80 rounded-2xl border border-green-200/50 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-100 rounded-xl">
                <ArrowUpCircle className="w-6 h-6 text-green-600" />
              </div>
              <TrendingUp className="w-5 h-5 text-green-500" />
            </div>
            <h3 className="text-sm text-gray-600 mb-1">Total Income</h3>
            <p className="text-3xl font-bold text-green-600">₹{totalIncome.toLocaleString()}</p>
          </div>
        </motion.div>
        
        {/* Total Expense */}
        <motion.div variants={item} className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-pink-500/5 rounded-2xl" />
          <div className="relative p-6 backdrop-blur-sm bg-white/80 rounded-2xl border border-red-200/50 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-red-100 rounded-xl">
                <ArrowDownCircle className="w-6 h-6 text-red-600" />
              </div>
              <TrendingUp className="w-5 h-5 text-red-500 rotate-180" />
            </div>
            <h3 className="text-sm text-gray-600 mb-1">Total Expense</h3>
            <p className="text-3xl font-bold text-red-600">₹{totalExpense.toLocaleString()}</p>
          </div>
        </motion.div>
        
        {/* Net Balance */}
        <motion.div variants={item} className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/5 rounded-2xl" />
          <div className="relative p-6 backdrop-blur-sm bg-white/80 rounded-2xl border border-purple-200/50 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl">
                <Wallet className="w-6 h-6 bg-gradient-to-br from-blue-600 to-purple-600 bg-clip-text text-transparent" />
              </div>
              <span className={`text-sm font-medium ${balance.total >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {balance.total >= 0 ? '+' : ''}{((balance.total / (totalIncome || 1)) * 100).toFixed(1)}%
              </span>
            </div>
            <h3 className="text-sm text-gray-600 mb-1">Net Balance</h3>
            <p className={`text-3xl font-bold bg-gradient-to-r ${balance.total >= 0 ? 'from-blue-600 to-purple-600' : 'from-red-600 to-pink-600'} bg-clip-text text-transparent`}>
              ₹{balance.total.toLocaleString()}
            </p>
          </div>
        </motion.div>
        
        {/* UPI & Cash Balance */}
        <motion.div variants={item} className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-blue-500/5 rounded-2xl" />
          <div className="relative p-6 backdrop-blur-sm bg-white/80 rounded-2xl border border-indigo-200/50 shadow-lg hover:shadow-xl transition-shadow">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-100 rounded-lg">
                    <CreditCard className="w-4 h-4 text-indigo-600" />
                  </div>
                  <span className="text-sm text-gray-600">UPI Cash</span>
                </div>
                <span className="font-bold text-indigo-600">₹{balance.upi.toLocaleString()}</span>
              </div>
              <div className="h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Banknote className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="text-sm text-gray-600">Hand Cash</span>
                </div>
                <span className="font-bold text-green-600">₹{balance.cash.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
      
      {/* Filters & Search */}
      <div className="space-y-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-5 h-5 text-gray-400" />
            
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as any)}
              className="px-4 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
            >
              <option value="all">All Types</option>
              {(filters?.transaction_types ?? []).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value as any)}
              className="px-4 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
            >
              <option value="all">All Methods</option>
              {(filters?.money_types ?? []).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-4 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
            >
              <option value="all">All Categories</option>
              {(filters?.categories ?? []).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      
      {/* Transactions Table */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200/50 bg-gradient-to-r from-blue-50/50 to-purple-50/50">
          <h2 className="font-bold text-lg">Recent Transactions</h2>
          <p className="text-sm text-gray-600">
            {txPage ? `${txPage.total_count} transaction${txPage.total_count !== 1 ? 's' : ''}` : 'Loading…'}
          </p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200/50">
              {transactions.length === 0 ? (
                <tr>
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
                      className={`hover:bg-gray-50/50 transition-colors ${kind === 'whatif' ? 'bg-amber-50/60' : ''}`}
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {format(new Date(transaction.date), 'MMM dd, yyyy')}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div className="flex items-center gap-2">
                          {transaction.is_pinned && <Pin className="w-3.5 h-3.5 text-purple-600 fill-current" />}
                          <span>{transaction.description || '—'}</span>
                          {kind === 'whatif' && (
                            <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-200 text-amber-800 rounded-full">WHAT-IF</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-3 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded-full">
                          {transaction.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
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
                      <td className="px-6 py-4 whitespace-nowrap text-right">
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
                          ₹{amount.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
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
                          <button
                            onClick={() => setPendingDelete(transaction)}
                            className="p-2 rounded-lg hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {txPage && txPage.total_pages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200/50">
            <button
              onClick={() => setPage((p) => p - 1)}
              disabled={!txPage.has_previous}
              className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {txPage.page} of {txPage.total_pages}
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={!txPage.has_next}
              className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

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
