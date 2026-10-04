import { useState } from 'react';
import { useData } from '../context/DataContext';
import { Target, Plus, AlertTriangle, TrendingUp, Edit2, Check, X, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { api, errorMessage } from '../lib/api';
import { useApi } from '../lib/useApi';

export function Budget() {
  const { dataVersion } = useData();
  const now = new Date();
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() });
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newCategory, setNewCategory] = useState('');
  const [newLimit, setNewLimit] = useState('');
  const [newThreshold, setNewThreshold] = useState('80');
  const [editLimit, setEditLimit] = useState('');
  const [saving, setSaving] = useState(false);

  const { data, error, reload } = useApi(() => api.getBudgets(period.month, period.year), [period.month, period.year, dataVersion]);
  const { data: categoryData } = useApi(() => api.getCategories(), []);

  const budgets = (data?.budget_data ?? []).map(b => ({
    id: b.id,
    category: b.category,
    limit: b.amount,
    spent: b.spent,
    status: b.status,
    alertThreshold: b.alert_threshold,
  }));

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();

    const limit = parseFloat(newLimit);
    if (!limit || limit <= 0) {
      toast.error('Please enter a valid budget limit');
      return;
    }

    if (!newCategory.trim()) {
      toast.error('Please enter a category name');
      return;
    }

    const threshold = Math.min(100, Math.max(0, parseInt(newThreshold, 10) || 80));

    setSaving(true);
    try {
      const res = await api.createBudget({
        category: newCategory.trim(),
        amount: limit,
        month: data?.selected_month ?? period.month,
        year: data?.selected_year ?? period.year,
        alert_threshold: threshold,
        period: 'MONTHLY',
      });
      toast.success(res.message || `Budget created for ${newCategory}`);
      setNewCategory('');
      setNewLimit('');
      setNewThreshold('80');
      setShowAddForm(false);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateBudget = async (budgetId: number) => {
    const limit = parseFloat(editLimit);
    if (!limit || limit <= 0) {
      toast.error('Please enter a valid budget limit');
      return;
    }

    try {
      await api.updateBudget(budgetId, { amount: limit });
      toast.success('Budget updated');
      setEditingId(null);
      setEditLimit('');
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleDeleteBudget = async (budgetId: number, category: string) => {
    try {
      await api.deleteBudget(budgetId);
      toast.success(`Budget for ${category} deleted`);
      await reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const startEditing = (budget: typeof budgets[0]) => {
    setEditingId(budget.id);
    setEditLimit(budget.limit.toString());
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return { bg: 'bg-red-500', text: 'text-red-600', light: 'bg-red-50' };
    if (percentage >= 80) return { bg: 'bg-orange-500', text: 'text-orange-600', light: 'bg-orange-50' };
    if (percentage >= 50) return { bg: 'bg-yellow-500', text: 'text-yellow-600', light: 'bg-yellow-50' };
    return { bg: 'bg-green-500', text: 'text-green-600', light: 'bg-green-50' };
  };

  const totalBudget = data?.total_budget ?? 0;
  const totalSpent = data?.total_spent ?? 0;
  const totalPercentage = data?.total_percentage ?? 0;

  return (
    <div className="space-y-8 pb-20 md:pb-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between flex-wrap gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="p-4 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl shadow-lg">
            <Target className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Budget Manager</h1>
            <p className="text-gray-600">Track spending limits by category</p>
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
        
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl shadow-lg hover:shadow-xl transition-all"
        >
          <Plus className="w-5 h-5" />
          <span>Add Budget</span>
        </motion.button>
      </motion.div>
      
      {error && <p className="text-red-600">{error}</p>}

      {/* Overall Summary */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg p-6"
      >
        <h2 className="text-xl font-bold mb-4">Overall Budget</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-xl">
            <p className="text-sm text-gray-600 mb-1">Total Budget</p>
            <p className="text-2xl font-bold text-blue-600">₹{totalBudget.toLocaleString()}</p>
          </div>
          
          <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl">
            <p className="text-sm text-gray-600 mb-1">Total Spent</p>
            <p className="text-2xl font-bold text-purple-600">₹{totalSpent.toLocaleString()}</p>
          </div>
          
          <div className="p-4 bg-gradient-to-br from-green-50 to-green-100/50 rounded-xl">
            <p className="text-sm text-gray-600 mb-1">Remaining</p>
            <p className="text-2xl font-bold text-green-600">₹{Math.max(0, totalBudget - totalSpent).toLocaleString()}</p>
          </div>
        </div>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Overall Progress</span>
            <span className={`font-bold ${getProgressColor(totalPercentage).text}`}>
              {totalPercentage.toFixed(1)}%
            </span>
          </div>
          <div className="h-4 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, totalPercentage)}%` }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className={`h-full rounded-full ${getProgressColor(totalPercentage).bg}`}
            />
          </div>
        </div>
      </motion.div>
      
      {/* Add Budget Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg overflow-hidden"
          >
            <div className="p-6 bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200/50">
              <h2 className="text-xl font-bold">Add New Budget</h2>
            </div>
            
            <form onSubmit={handleAddBudget} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category Name</label>
                <input
                  type="text"
                  list="budget-categories"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="e.g., Food, Travels, Rent"
                  maxLength={50}
                  required
                  className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Budget Limit</label>
                <input
                  type="number"
                  value={newLimit}
                  onChange={(e) => setNewLimit(e.target.value)}
                  placeholder="Enter budget limit"
                  step="0.01"
                  required
                  className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Alert at (% used)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newThreshold}
                  onChange={(e) => setNewThreshold(e.target.value)}
                  className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all"
                />
              </div>

              <datalist id="budget-categories">
                {(categoryData?.categories ?? []).map(c => <option key={c} value={c} />)}
              </datalist>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium hover:shadow-lg transition-all"
                >
                  Create Budget
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setNewCategory('');
                    setNewLimit('');
                  }}
                  className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Budget Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {budgets.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="col-span-full p-12 text-center bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-lg"
          >
            <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-400 mb-2">No Budgets Yet</h3>
            <p className="text-gray-500 mb-6">Create your first budget to start tracking spending limits</p>
            <button
              onClick={() => setShowAddForm(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all"
            >
              Create Budget
            </button>
          </motion.div>
        ) : (
          budgets.map((budget, index) => {
            const percentage = budget.limit > 0 ? (budget.spent / budget.limit) * 100 : 0;
            const colors = getProgressColor(percentage);
            const isEditing = editingId === budget.id;
            const remaining = budget.limit - budget.spent;
            
            return (
              <motion.div
                key={budget.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                className={`relative overflow-hidden bg-white/80 backdrop-blur-sm rounded-2xl border shadow-lg hover:shadow-xl transition-all ${
                  percentage >= 100 ? 'border-red-300' :
                  percentage >= 80 ? 'border-orange-300' :
                  'border-gray-200/50'
                }`}
              >
                <div className={`absolute inset-0 ${colors.light} opacity-30`} />
                
                <div className="relative p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-3 ${colors.light} rounded-xl`}>
                        <Target className={`w-6 h-6 ${colors.text}`} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">{budget.category}</h3>
                        <p className="text-sm text-gray-600">
                          {budget.status === 'danger' ? 'Budget exceeded!' :
                           budget.status === 'warning' ? 'Almost at limit' :
                           'On track'}
                        </p>
                      </div>
                    </div>
                    
                    {!isEditing ? (
                      <div className="flex gap-1">
                        <button
                          onClick={() => startEditing(budget)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Edit limit"
                        >
                          <Edit2 className="w-5 h-5 text-gray-600" />
                        </button>
                        <button
                          onClick={() => handleDeleteBudget(budget.id, budget.category)}
                          className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                          title="Delete budget"
                        >
                          <Trash2 className="w-5 h-5 text-red-500" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateBudget(budget.id)}
                          className="p-2 hover:bg-green-100 rounded-lg transition-colors"
                        >
                          <Check className="w-5 h-5 text-green-600" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingId(null);
                            setEditLimit('');
                          }}
                          className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                        >
                          <X className="w-5 h-5 text-red-600" />
                        </button>
                      </div>
                    )}
                  </div>
                  
                  {percentage >= 80 && (
                    <div className={`flex items-center gap-2 mb-4 p-3 ${colors.light} rounded-lg border ${
                      percentage >= 100 ? 'border-red-300' : 'border-orange-300'
                    }`}>
                      <AlertTriangle className={`w-5 h-5 ${colors.text}`} />
                      <span className={`text-sm font-medium ${colors.text}`}>
                        {percentage >= 100 
                          ? `Exceeded by ₹${Math.abs(remaining).toLocaleString()}`
                          : `Only ₹${remaining.toLocaleString()} remaining`
                        }
                      </span>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Spent</p>
                      <p className={`text-lg font-bold ${colors.text}`}>
                        ₹{budget.spent.toLocaleString()}
                      </p>
                    </div>
                    
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Limit</p>
                      {isEditing ? (
                        <input
                          type="number"
                          value={editLimit}
                          onChange={(e) => setEditLimit(e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                        />
                      ) : (
                        <p className="text-lg font-bold text-gray-900">
                          ₹{budget.limit.toLocaleString()}
                        </p>
                      )}
                    </div>
                    
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Remaining</p>
                      <p className={`text-lg font-bold ${remaining >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        ₹{remaining.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Progress</span>
                      <span className={`font-bold ${colors.text}`}>{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, percentage)}%` }}
                        transition={{ delay: 0.3 + index * 0.1, duration: 0.8 }}
                        className={`h-full rounded-full ${colors.bg}`}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
