import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useData, PaymentMethod } from '../context/DataContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { CreditCard, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, todayISO } from '../lib/api';

interface AddSavingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedGoalId?: string;
  mode?: 'add' | 'withdraw';
}

export function AddSavingsModal({ isOpen, onClose, preselectedGoalId, mode = 'add' }: AddSavingsModalProps) {
  const { addToSavings, withdrawFromSavings, savingsGoals, balances: balance } = useData();
  const isWithdraw = mode === 'withdraw';
  const [selectedGoalId, setSelectedGoalId] = useState('');
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState<PaymentMethod>('upi');
  const [note, setNote] = useState('');
  const [spentOn, setSpentOn] = useState('');
  const [date, setDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (preselectedGoalId) {
      setSelectedGoalId(preselectedGoalId);
    }
  }, [preselectedGoalId]);

  const selectableGoals = isWithdraw
    ? savingsGoals.filter(g => g.currentAmount > 0)
    : savingsGoals.filter(g => g.status !== 'completed');
  const selectedGoal = savingsGoals.find(g => g.id === selectedGoalId);
  const availableBalance = isWithdraw
    ? selectedGoal?.currentAmount ?? 0
    : source === 'upi' ? balance.upi : balance.cash;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedGoalId) {
      toast.error('Please select a savings goal');
      return;
    }

    if (!amount || Number(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (Number(amount) > availableBalance) {
      toast.error(
        isWithdraw
          ? `This goal only has ₹${availableBalance.toLocaleString()} saved`
          : `Insufficient balance! You have ₹${availableBalance.toLocaleString()} available in ${source === 'upi' ? 'UPI' : 'Cash'}`,
      );
      return;
    }

    setSaving(true);
    try {
      const message = isWithdraw
        ? await withdrawFromSavings({
            goalId: selectedGoalId,
            amount: Number(amount),
            source,
            spentOn: spentOn.trim() || undefined,
            note: note.trim() || undefined,
            date,
          })
        : await addToSavings({
            goalId: selectedGoalId,
            amount: Number(amount),
            source,
            note: note.trim() || undefined,
            date,
          });
      toast.success(isWithdraw ? message : `${message} 💰`);
      resetForm();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setSelectedGoalId('');
    setAmount('');
    setSource('upi');
    setNote('');
    setSpentOn('');
    setDate(todayISO());
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const remaining = selectedGoal ? selectedGoal.targetAmount - selectedGoal.currentAmount : 0;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-gradient-to-br from-white via-blue-50/30 to-purple-50/30 border-purple-200 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {isWithdraw ? 'Withdraw from Savings' : 'Add to Savings'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Select Goal */}
          <div className="space-y-3">
            <Label className="text-gray-700 font-semibold text-lg">Select Goal</Label>
            <Select value={selectedGoalId} onValueChange={setSelectedGoalId}>
              <SelectTrigger className="h-14 text-lg bg-white border-purple-200">
                <SelectValue placeholder="Choose a savings goal" />
              </SelectTrigger>
              <SelectContent>
                {selectableGoals.map(goal => (
                  <SelectItem key={goal.id} value={goal.id}>
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{goal.emoji}</span>
                      <span>{goal.title}</span>
                      <span className="text-gray-500 text-sm ml-2">
                        (₹{goal.currentAmount.toLocaleString()} / ₹{goal.targetAmount.toLocaleString()})
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedGoal && !isWithdraw && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 rounded-xl bg-purple-50 border border-purple-200"
              >
                <p className="text-sm text-gray-600">
                  <span className="font-semibold text-purple-600">
                    ₹{remaining.toLocaleString()}
                  </span>{' '}
                  remaining to complete this goal
                </p>
              </motion.div>
            )}
          </div>

          {/* Amount */}
          <div className="space-y-3">
            <Label htmlFor="amount" className="text-gray-700 font-semibold text-lg">
              {isWithdraw ? 'Amount to Withdraw' : 'Amount to Save'}
            </Label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl text-gray-600 font-semibold">
                ₹
              </span>
              <Input
                id="amount"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="5000"
                className="h-16 text-2xl pl-10 bg-white border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                min="1"
                max={availableBalance}
              />
            </div>
            {!isWithdraw && remaining > 0 && (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAmount(Math.min(remaining, availableBalance).toString())}
                  className="text-xs border-purple-200 hover:bg-purple-50"
                >
                  Complete Goal (₹{Math.min(remaining, availableBalance).toLocaleString()})
                </Button>
              </div>
            )}
          </div>

          {/* Source */}
          <div className="space-y-3">
            <Label className="text-gray-700 font-semibold text-lg">{isWithdraw ? 'Return Money To' : 'Money Source'}</Label>
            <div className="grid grid-cols-2 gap-4">
              <motion.button
                type="button"
                onClick={() => setSource('upi')}
                className={`p-4 rounded-2xl border-2 transition-all ${
                  source === 'upi'
                    ? 'border-purple-600 bg-purple-100'
                    : 'border-gray-200 hover:border-purple-300 bg-white'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <CreditCard className={`w-8 h-8 mx-auto mb-2 ${source === 'upi' ? 'text-purple-600' : 'text-gray-400'}`} />
                <p className={`font-semibold ${source === 'upi' ? 'text-purple-600' : 'text-gray-700'}`}>
                  UPI / Bank
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Balance: ₹{balance.upi.toLocaleString()}
                </p>
              </motion.button>

              <motion.button
                type="button"
                onClick={() => setSource('cash')}
                className={`p-4 rounded-2xl border-2 transition-all ${
                  source === 'cash'
                    ? 'border-purple-600 bg-purple-100'
                    : 'border-gray-200 hover:border-purple-300 bg-white'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Wallet className={`w-8 h-8 mx-auto mb-2 ${source === 'cash' ? 'text-purple-600' : 'text-gray-400'}`} />
                <p className={`font-semibold ${source === 'cash' ? 'text-purple-600' : 'text-gray-700'}`}>
                  Cash
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Balance: ₹{balance.cash.toLocaleString()}
                </p>
              </motion.button>
            </div>
          </div>

          {isWithdraw && (
            <div className="space-y-2">
              <Label htmlFor="spentOn" className="text-gray-700 font-semibold">
                Spent directly on (Optional)
              </Label>
              <Input
                id="spentOn"
                value={spentOn}
                onChange={(e) => setSpentOn(e.target.value)}
                placeholder="e.g., Medical. Leave empty to return the money to your balance"
                className="bg-white border-purple-200"
                maxLength={100}
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="savingsDate" className="text-gray-700 font-semibold">
              Date
            </Label>
            <Input
              id="savingsDate"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-white border-purple-200"
            />
          </div>

          {/* Note */}
          <div className="space-y-2">
            <Label htmlFor="note" className="text-gray-700 font-semibold">
              Note (Optional)
            </Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note about this savings..."
              rows={3}
              className="bg-white border-purple-200 focus:border-purple-400 focus:ring-purple-400 resize-none"
              maxLength={255}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              onClick={handleClose}
              variant="outline"
              className="flex-1 h-14 text-lg bg-white border-purple-200 text-gray-700 hover:bg-purple-50"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="flex-1 h-14 text-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold"
            >
              {saving ? 'Saving…' : isWithdraw ? 'Withdraw' : 'Add to Savings'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
