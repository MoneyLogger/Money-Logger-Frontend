import { useState } from 'react';
import { motion } from 'motion/react';
import { useData } from '../context/DataContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { errorMessage, todayISO } from '../lib/api';
import { formatINR } from '../lib/money';

interface CreateGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const popularEmojis = ['💻', '📱', '🏠', '🚗', '✈️', '🎮', '📚', '💍', '🏖️', '🎸', '📷', '⌚', '🏦', '💰', '🎯', '🌟'];

export function CreateGoalModal({ isOpen, onClose }: CreateGoalModalProps) {
  const { addSavingsGoal } = useData();
  const [title, setTitle] = useState('');
  const [emoji, setEmoji] = useState('🎯');
  const [targetAmount, setTargetAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Please enter a goal title');
      return;
    }

    if (!targetAmount || Number(targetAmount) <= 0) {
      toast.error('Please enter a valid target amount');
      return;
    }

    if (deadline && deadline <= todayISO()) {
      toast.error('Deadline must be in the future');
      return;
    }

    setSaving(true);
    try {
      await addSavingsGoal({
        title: title.trim(),
        emoji,
        targetAmount: Number(targetAmount),
        deadline: deadline || undefined,
      });
      toast.success('Savings goal created! 🎯');
      resetForm();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setEmoji('🎯');
    setTargetAmount('');
    setDeadline('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-white bg-gradient-to-br from-white via-blue-50/30 to-purple-50/30 border-purple-200 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Create New Savings Goal
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Emoji Selector */}
          <div className="space-y-3">
            <Label className="text-gray-700 font-semibold text-lg">Choose an Icon</Label>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
              {popularEmojis.map((e) => (
                <motion.button
                  key={e}
                  type="button"
                  onClick={() => setEmoji(e)}
                  className={`w-full aspect-square max-w-12 text-2xl rounded-xl border-2 transition-all ${
                    emoji === e
                      ? 'border-purple-600 bg-purple-100 scale-110'
                      : 'border-gray-200 hover:border-purple-300 hover:bg-purple-50'
                  }`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {e}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Goal Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-gray-700 font-semibold text-lg">
              Goal Name
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., New Laptop, Dream Vacation, Emergency Fund"
              className="h-14 text-lg bg-white border-purple-200 focus:border-purple-400 focus:ring-purple-400"
              maxLength={100}
            />
          </div>

          {/* Target Amount */}
          <div className="space-y-2">
            <Label htmlFor="amount" className="text-gray-700 font-semibold text-lg">
              Target Amount
            </Label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl text-gray-600 font-semibold">
                ₹
              </span>
              <Input
                id="amount"
                type="number"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="50000"
                className="h-14 text-xl pl-10 bg-white border-purple-200 focus:border-purple-400 focus:ring-purple-400"
                min="1"
              />
            </div>
          </div>

          {/* Deadline */}
          <div className="space-y-2">
            <Label htmlFor="deadline" className="text-gray-700 font-semibold text-lg">
              Target Date (Optional)
            </Label>
            <Input
              id="deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="h-14 text-lg bg-white border-purple-200 focus:border-purple-400 focus:ring-purple-400"
              min={new Date().toISOString().split('T')[0]}
            />
          </div>

          {/* Preview */}
          {title && targetAmount && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-6 rounded-2xl bg-gradient-to-br from-purple-100 to-pink-100 border-2 border-purple-300"
            >
              <p className="text-sm text-gray-600 mb-2">Preview:</p>
              <div className="flex items-center gap-3">
                <span className="text-4xl">{emoji}</span>
                <div>
                  <p className="font-bold text-xl text-gray-900">{title}</p>
                  <p className="text-lg text-purple-600">
                    Target: {formatINR(Number(targetAmount))}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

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
              Create Goal
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
