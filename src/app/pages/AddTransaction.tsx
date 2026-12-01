import { useState } from 'react';
import { useData, TransactionType, PaymentMethod, toMoneyType } from '../context/DataContext';
import { useNavigate } from 'react-router';
import { ArrowUpCircle, ArrowDownCircle, ArrowRightLeft, CreditCard, Banknote, Calendar, Tag, FileText, IndianRupee } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { api, errorMessage, todayISO } from '../lib/api';
import { useApi } from '../lib/useApi';
import { CategoryDropdown } from '../components/CategoryDropdown';
import { formatINR, parseAmountInput } from '../lib/money';

const FALLBACK_CATEGORIES = ['Food', 'Snacks', 'Salary', 'Family', 'Friend', 'Rent', 'Travels', 'Home Things', 'Loan', 'Purchasing', 'Cashback', 'Others'];

export function AddTransaction() {
  const { addTransaction, balances: balance } = useData();
  const navigate = useNavigate();
  const { data: categoryData } = useApi(() => api.getCategories(), []);
  const categories = categoryData?.categories ?? FALLBACK_CATEGORIES;

  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState('Food');
  const [customCategory, setCustomCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayISO());
  const [submitting, setSubmitting] = useState(false);

  // For switch transactions
  const [fromMethod, setFromMethod] = useState<PaymentMethod>('upi');
  const [toMethod, setToMethod] = useState<PaymentMethod>('cash');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Exact amount as typed (up to 2 decimals), sent as a string so no paisa is lost.
    const exactAmount = parseAmountInput(amount);
    if (!exactAmount) {
      toast.error('Enter an amount greater than 0, with at most 2 decimals');
      return;
    }

    if (type === 'switch' && fromMethod === toMethod) {
      toast.error('Cannot transfer to the same payment method');
      return;
    }

    const finalCategory = category === '__custom' ? customCategory.trim() : category;
    if (type !== 'switch' && !finalCategory) {
      toast.error('Please enter a category');
      return;
    }

    setSubmitting(true);
    try {
      const result = await addTransaction(
        type === 'switch'
          ? {
              transaction_type: 'SWITCH',
              switch_direction: fromMethod === 'upi' ? 'UPI_TO_HAND' : 'HAND_TO_UPI',
              amount: exactAmount,
              date,
              description: description.trim(),
            }
          : {
              transaction_type: type === 'income' ? 'INCOME' : 'EXPENSE',
              money_type: toMoneyType(paymentMethod),
              amount: exactAmount,
              category: finalCategory,
              description: description.trim(),
              date,
            },
      );

      if (result.queued) {
        toast.info(`${formatINR(exactAmount)} saved on this device. It will sync automatically when you're back online.`);
      } else if (result.whatif) {
        toast.success('What-If transaction created (simulated, not saved for real)');
      } else if (type === 'switch') {
        toast.success(`Transferred ${formatINR(exactAmount)} from ${fromMethod === 'upi' ? 'UPI' : 'cash'} to ${toMethod === 'upi' ? 'UPI' : 'cash'}`);
      } else {
        toast.success(`${type === 'income' ? 'Income' : 'Expense'} added successfully`);
      }

      setAmount('');
      setDescription('');
      setDate(todayISO());
      navigate('/');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/80 backdrop-blur-sm rounded-3xl border border-gray-200/50 shadow-xl overflow-hidden"
      >
        {/* Header */}
        <div className="p-5 sm:p-8 bg-gradient-to-r from-blue-50 to-purple-50 border-b border-gray-200/50">
          <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Add Transaction
          </h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1 sm:mt-2">Record your income, expense, or transfer money</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-4 sm:p-8 space-y-5 sm:space-y-6">
          {/* Transaction Type Toggle */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Transaction Type</label>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setType('income')}
                className={`relative p-3 sm:p-4 rounded-xl border-2 transition-all ${
                  type === 'income'
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 bg-white hover:border-green-300'
                }`}
              >
                <ArrowUpCircle className={`w-6 h-6 mx-auto mb-2 ${
                  type === 'income' ? 'text-green-600' : 'text-gray-400'
                }`} />
                <span className={`text-sm font-medium ${
                  type === 'income' ? 'text-green-700' : 'text-gray-600'
                }`}>
                  Income
                </span>
              </button>
              
              <button
                type="button"
                onClick={() => setType('expense')}
                className={`relative p-3 sm:p-4 rounded-xl border-2 transition-all ${
                  type === 'expense'
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-200 bg-white hover:border-red-300'
                }`}
              >
                <ArrowDownCircle className={`w-6 h-6 mx-auto mb-2 ${
                  type === 'expense' ? 'text-red-600' : 'text-gray-400'
                }`} />
                <span className={`text-sm font-medium ${
                  type === 'expense' ? 'text-red-700' : 'text-gray-600'
                }`}>
                  Expense
                </span>
              </button>
              
              <button
                type="button"
                onClick={() => setType('switch')}
                className={`relative p-3 sm:p-4 rounded-xl border-2 transition-all ${
                  type === 'switch'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-blue-300'
                }`}
              >
                <ArrowRightLeft className={`w-6 h-6 mx-auto mb-2 ${
                  type === 'switch' ? 'text-blue-600' : 'text-gray-400'
                }`} />
                <span className={`text-sm font-medium ${
                  type === 'switch' ? 'text-blue-700' : 'text-gray-600'
                }`}>
                  Switch
                </span>
              </button>
            </div>
          </div>
          
          {/* Amount Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Amount</label>
            <div className="relative">
              <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-400" />
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                step="0.01"
                required
                className="w-full pl-12 pr-4 py-4 text-2xl font-bold bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
              />
            </div>
          </div>
          
          {type === 'switch' ? (
            /* Switch Transfer UI */
            <div className="space-y-4">
              <div className="p-6 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border border-blue-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
                    <select
                      value={fromMethod}
                      onChange={(e) => { const m = e.target.value as PaymentMethod; setFromMethod(m); setToMethod(m === 'upi' ? 'cash' : 'upi'); }}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    >
                      <option value="upi">UPI Cash ({formatINR(balance.upi)})</option>
                      <option value="cash">Hand Cash ({formatINR(balance.cash)})</option>
                    </select>
                  </div>
                  
                  <ArrowRightLeft className="w-8 h-8 text-blue-600 mx-6" />
                  
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">To</label>
                    <select
                      value={toMethod}
                      onChange={(e) => { const m = e.target.value as PaymentMethod; setToMethod(m); setFromMethod(m === 'upi' ? 'cash' : 'upi'); }}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    >
                      <option value="upi">UPI Cash ({formatINR(balance.upi)})</option>
                      <option value="cash">Hand Cash ({formatINR(balance.cash)})</option>
                    </select>
                  </div>
                </div>
                
                <div className="text-sm text-gray-600 text-center">
                  Available balance: {formatINR((fromMethod === 'upi' ? balance.upi : balance.cash))}
                </div>
              </div>
            </div>
          ) : (
            /* Regular Income/Expense UI */
            <>
              <div>
                <label id="add-category-label" className="block text-sm font-medium text-gray-700 mb-3">Category</label>
                <CategoryDropdown
                  value={category}
                  onChange={setCategory}
                  options={categories}
                  allowCustom
                  labelId="add-category-label"
                  icon={<Tag className="w-5 h-5 text-gray-400 shrink-0" />}
                  triggerClassName="px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none"
                />
                {category === '__custom' && (
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Category name"
                    maxLength={50}
                    className="mt-3 w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                  />
                )}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Payment Method</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`p-3 sm:p-4 rounded-xl border-2 transition-all ${
                      paymentMethod === 'upi'
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-gray-200 bg-white hover:border-indigo-300'
                    }`}
                  >
                    <CreditCard className={`w-6 h-6 mx-auto mb-2 ${
                      paymentMethod === 'upi' ? 'text-indigo-600' : 'text-gray-400'
                    }`} />
                    <span className={`text-sm font-medium block ${
                      paymentMethod === 'upi' ? 'text-indigo-700' : 'text-gray-600'
                    }`}>
                      UPI Cash
                    </span>
                    <span className="text-xs text-gray-500">{formatINR(balance.upi)}</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`p-3 sm:p-4 rounded-xl border-2 transition-all ${
                      paymentMethod === 'cash'
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-200 bg-white hover:border-green-300'
                    }`}
                  >
                    <Banknote className={`w-6 h-6 mx-auto mb-2 ${
                      paymentMethod === 'cash' ? 'text-green-600' : 'text-gray-400'
                    }`} />
                    <span className={`text-sm font-medium block ${
                      paymentMethod === 'cash' ? 'text-green-700' : 'text-gray-600'
                    }`}>
                      Hand Cash
                    </span>
                    <span className="text-xs text-gray-500">{formatINR(balance.cash)}</span>
                  </button>
                </div>
              </div>
            </>
          )}
          
          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Description</label>
            <div className="relative">
              <FileText className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter a description (optional)..."
                maxLength={200}
                rows={3}
                className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all resize-none"
              />
            </div>
          </div>
          
          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Date</label>
            <div className="relative">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full pl-12 pr-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
              />
            </div>
          </div>
          
          {/* Submit Button */}
          <motion.button
            type="submit"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            disabled={submitting}
            className={`w-full py-4 rounded-xl disabled:opacity-60 font-bold text-white shadow-lg hover:shadow-xl transition-all ${
              type === 'income' ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
              type === 'expense' ? 'bg-gradient-to-r from-red-500 to-pink-600' :
              'bg-gradient-to-r from-blue-500 to-purple-600'
            }`}
          >
            {submitting ? 'Saving…' : type === 'switch' ? 'Transfer Money' : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
