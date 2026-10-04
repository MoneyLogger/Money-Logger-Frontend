import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Note, NoteCategory, NotePriority, NoteColor, useData } from '../context/DataContext';
import { X, Pin } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { errorMessage } from '../lib/api';

interface NoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingNote?: Note;
}

const noteColors: { value: NoteColor; label: string; preview: string }[] = [
  { value: 'yellow', label: 'Yellow', preview: 'bg-gradient-to-br from-yellow-200 to-yellow-300' },
  { value: 'pink', label: 'Pink', preview: 'bg-gradient-to-br from-pink-200 to-pink-300' },
  { value: 'blue', label: 'Blue', preview: 'bg-gradient-to-br from-blue-200 to-blue-300' },
  { value: 'green', label: 'Green', preview: 'bg-gradient-to-br from-green-200 to-green-300' },
  { value: 'purple', label: 'Purple', preview: 'bg-gradient-to-br from-purple-200 to-purple-300' },
  { value: 'red', label: 'Red', preview: 'bg-gradient-to-br from-red-200 to-red-300' },
];

const categories: { value: NoteCategory; label: string }[] = [
  { value: 'important', label: 'Important' },
  { value: 'goals', label: 'Goals' },
  { value: 'reminder', label: 'Reminder' },
  { value: 'ideas', label: 'Ideas' },
];

const priorities: { value: NotePriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function NoteModal({ isOpen, onClose, editingNote }: NoteModalProps) {
  const { addNote, updateNote } = useData();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState<NoteColor>('yellow');
  const [category, setCategory] = useState<NoteCategory>('ideas');
  const [priority, setPriority] = useState<NotePriority>('medium');
  const [isPinned, setIsPinned] = useState(false);
  const [reminderDate, setReminderDate] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingNote) {
      setTitle(editingNote.title);
      setContent(editingNote.content);
      setColor(editingNote.color);
      setCategory(editingNote.category);
      setPriority(editingNote.priority);
      setIsPinned(editingNote.isPinned);
      setReminderDate(editingNote.reminderDate ? editingNote.reminderDate.split('T')[0] : '');
    } else {
      // Reset form
      setTitle('');
      setContent('');
      setColor('yellow');
      setCategory('ideas');
      setPriority('medium');
      setIsPinned(false);
      setReminderDate('');
    }
  }, [editingNote, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Please enter a title');
      return;
    }

    if (!content.trim()) {
      toast.error('Please enter some content');
      return;
    }

    const payload = {
      title: title.trim(),
      content: content.trim(),
      color,
      category,
      priority,
      isPinned,
      reminderDate: reminderDate || undefined,
    };

    setSaving(true);
    try {
      if (editingNote) {
        await updateNote(editingNote.id, payload);
        toast.success('Note updated successfully');
      } else {
        await addNote(payload);
        toast.success('Note created successfully');
      }
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-white via-blue-50/30 to-purple-50/30 border-purple-200 text-gray-900 max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent" style={{ fontFamily: 'Outfit, sans-serif' }}>
            {editingNote ? 'Edit Note' : 'Create New Note'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-gray-700 font-semibold" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Title
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Save ₹10,000 this month"
              className="bg-white border-purple-200 text-gray-900 placeholder:text-gray-400 text-lg focus:border-purple-400 focus:ring-purple-400"
              style={{ fontFamily: 'Caveat, cursive', fontSize: '1.5rem' }}
              maxLength={200}
            />
          </div>

          {/* Content */}
          <div className="space-y-2">
            <Label htmlFor="content" className="text-gray-700 font-semibold" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Description
            </Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note here..."
              rows={6}
              className="bg-white border-purple-200 text-gray-900 placeholder:text-gray-400 resize-none text-base focus:border-purple-400 focus:ring-purple-400"
              style={{ fontFamily: 'Caveat, cursive', fontSize: '1.2rem', lineHeight: '1.6' }}
              maxLength={500}
            />
            <div className="text-xs text-gray-600 text-right" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              {content.length}/500
            </div>
          </div>

          {/* Color Picker */}
          <div className="space-y-2">
            <Label className="text-gray-700 font-semibold" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Sticky Note Color
            </Label>
            <div className="flex gap-3">
              {noteColors.map((colorOption) => (
                <motion.button
                  key={colorOption.value}
                  type="button"
                  onClick={() => setColor(colorOption.value)}
                  className={`relative w-12 h-12 rounded-lg ${colorOption.preview} border-2 ${
                    color === colorOption.value ? 'border-white scale-110' : 'border-transparent'
                  } transition-all`}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  title={colorOption.label}
                >
                  {color === colorOption.value && (
                    <motion.div
                      layoutId="selectedColor"
                      className="absolute inset-0 border-2 border-white rounded-lg"
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Category and Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-gray-700 font-semibold" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                Category
              </Label>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                      category === cat.value
                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                        : 'bg-white border border-purple-200 text-gray-600 hover:bg-purple-50'
                    }`}
                    style={{ fontFamily: 'DM Sans, sans-serif' }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-gray-700 font-semibold" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                Priority
              </Label>
              <div className="flex gap-2">
                {priorities.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    className={`flex-1 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      priority === p.value
                        ? p.value === 'high'
                          ? 'bg-red-500 text-white'
                          : p.value === 'medium'
                          ? 'bg-yellow-500 text-white'
                          : 'bg-green-500 text-white'
                        : 'bg-white border border-purple-200 text-gray-600 hover:bg-purple-50'
                    }`}
                    style={{ fontFamily: 'DM Sans, sans-serif' }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Reminder Date */}
          <div className="space-y-2">
            <Label htmlFor="reminder" className="text-gray-700 font-semibold" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Date
            </Label>
            <Input
              id="reminder"
              type="date"
              value={reminderDate}
              onChange={(e) => setReminderDate(e.target.value)}
              className="bg-white border-purple-200 text-gray-900 focus:border-purple-400 focus:ring-purple-400"
              style={{ fontFamily: 'DM Sans, sans-serif' }}
            />
          </div>

          {/* Pin Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPinned(!isPinned)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                isPinned
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                  : 'bg-white border border-purple-200 text-gray-600 hover:bg-purple-50'
              }`}
              style={{ fontFamily: 'DM Sans, sans-serif' }}
            >
              <Pin className={`w-4 h-4 ${isPinned ? 'fill-current' : ''}`} />
              {isPinned ? 'Pinned' : 'Pin this note'}
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="flex-1 bg-white border-purple-200 text-gray-700 hover:bg-purple-50"
              style={{ fontFamily: 'DM Sans, sans-serif' }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold"
              style={{ fontFamily: 'DM Sans, sans-serif' }}
            >
              {editingNote ? 'Update Note' : 'Create Note'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
