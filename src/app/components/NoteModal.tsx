import { useState, useEffect, FormEvent, CSSProperties } from 'react';
import { format } from 'date-fns';
import { Note, NoteCategory, NotePriority, NoteColor, useData } from '../context/DataContext';
import { X, Plus, Pencil, Loader2, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from './ui/drawer';
import { useIsMobile } from './ui/use-mobile';
import { toast } from 'sonner';
import { errorMessage } from '../lib/api';

interface NoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingNote?: Note;
}

/** Paper colours copied from the Django note form (templates/notes/note_form.html). */
export const paper: Record<NoteColor, { paper: string; edge: string; pin: string; pinShadow: string; label: string }> = {
  yellow: { paper: '#ffe35a', edge: '#f7ce1d', pin: '#bf7500', pinShadow: '#965b00', label: 'Yellow' },
  pink: { paper: '#f5a7cf', edge: '#f66fb5', pin: '#db0872', pinShadow: '#b0065e', label: 'Pink' },
  green: { paper: '#8ef0b2', edge: '#53de84', pin: '#0b9b43', pinShadow: '#06742f', label: 'Green' },
  blue: { paper: '#9ed0fb', edge: '#69aef9', pin: '#2563eb', pinShadow: '#1d4ed8', label: 'Blue' },
  purple: { paper: '#ddb6fb', edge: '#ca8dff', pin: '#8b1fe8', pinShadow: '#6d16bd', label: 'Purple' },
  red: { paper: '#ffb0d4', edge: '#ff86c2', pin: '#db0872', pinShadow: '#b0065e', label: 'Red' },
};

const categories: { value: NoteCategory; label: string }[] = [
  { value: 'important', label: 'Important' },
  { value: 'goals', label: 'Goals' },
  { value: 'reminder', label: 'Reminder' },
  { value: 'ideas', label: 'Ideas' },
];

const priorities: { value: NotePriority; label: string; badge: string; short: string }[] = [
  { value: 'high', label: 'High', badge: 'bg-red-500 text-white', short: 'HIGH' },
  { value: 'medium', label: 'Medium', badge: 'bg-yellow-500 text-yellow-950', short: 'MED' },
  { value: 'low', label: 'Low', badge: 'bg-green-600 text-white', short: 'LOW' },
];

const kalam: CSSProperties = { fontFamily: "'Kalam', cursive" };

const labelCls = 'block text-[0.72rem] font-extrabold uppercase tracking-[0.03em] text-slate-700 mb-2';
const inputCls =
  'w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white/90 text-slate-900 outline-none focus:border-purple-400 focus:ring-4 focus:ring-purple-500/10';

export function StickyPreview({
  title,
  content,
  color,
  category,
  priority,
  date,
  pinned,
}: {
  title: string;
  content: string;
  color: NoteColor;
  category: NoteCategory;
  priority: NotePriority;
  date: string;
  pinned: boolean;
}) {
  const c = paper[color];
  const p = priorities.find((x) => x.value === priority)!;
  return (
    <article
      className="relative min-h-[260px] sm:min-h-[340px] rounded-lg border px-6 pt-8 pb-14 -rotate-1 shadow-[0_22px_34px_rgba(15,23,42,0.15)] transition-colors"
      style={{
        borderColor: c.edge,
        background: `radial-gradient(circle at top right, rgba(255,255,255,.34), transparent 46%), linear-gradient(135deg, ${c.paper}, color-mix(in srgb, ${c.paper} 84%, white 16%))`,
      }}
    >
      {pinned && (
        <span
          className="absolute -top-3 left-1/2 -translate-x-1/2 w-[26px] h-[26px] rounded-full"
          style={{ background: c.pin, boxShadow: `0 3px 0 ${c.pinShadow}, 0 8px 16px rgba(15,23,42,.18)` }}
        />
      )}
      <div className="flex items-center gap-2.5 flex-wrap mb-4">
        <span className={`inline-flex items-center h-[26px] px-2.5 rounded-full text-[0.78rem] font-extrabold ${p.badge}`}>{p.short}</span>
        <span className="inline-flex items-center h-[26px] px-2.5 rounded-full bg-white/50 border border-white/30 text-slate-700 text-[0.78rem] font-bold">
          {categories.find((x) => x.value === category)?.label}
        </span>
        {pinned && (
          <span className="inline-flex items-center h-[26px] px-2.5 rounded-full bg-white/50 border border-white/30 text-slate-700 text-[0.78rem] font-bold">Pinned</span>
        )}
      </div>
      <h2 className="text-[1.75rem] sm:text-[2rem] leading-[1.12] font-bold text-slate-900 break-words" style={kalam}>
        {title.trim() || 'Fresh idea for the board'}
      </h2>
      <p className="mt-3 text-[1.08rem] leading-[1.65] text-slate-700 whitespace-pre-line break-words" style={kalam}>
        {content.trim() || 'Write reminders, goals, money ideas, or quick plans. The note preview updates as you type.'}
      </p>
      <p className="absolute left-6 right-6 bottom-5 text-sm font-bold text-slate-500">
        {date ? format(new Date(`${date}T00:00:00`), 'MMM d, yyyy') : 'Today'}
      </p>
    </article>
  );
}

export function NoteModal({ isOpen, onClose, editingNote }: NoteModalProps) {
  const { addNote, updateNote } = useData();
  const isMobile = useIsMobile();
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
      setCategory(editingNote.category === 'archived' ? 'ideas' : editingNote.category);
      setPriority(editingNote.priority);
      setIsPinned(editingNote.isPinned);
      setReminderDate(editingNote.reminderDate ? editingNote.reminderDate.split('T')[0] : '');
    } else {
      setTitle('');
      setContent('');
      setColor('yellow');
      setCategory('ideas');
      setPriority('medium');
      setIsPinned(false);
      setReminderDate('');
    }
  }, [editingNote, isOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return toast.error('Please enter a title');
    if (!content.trim()) return toast.error('Please write the note');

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
        toast.success('Note updated');
      } else {
        const res = await addNote(payload);
        if (res.queued) toast.info(res.message);
        else toast.success(res.message);
      }
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const action = editingNote ? 'Edit' : 'Create';

  const body = (
    <div className="grid lg:grid-cols-[1.2fr_0.85fr] gap-5 lg:gap-6 p-4 sm:p-6">
      {/* Form panel */}
      <section className="relative rounded-3xl border border-white/40 bg-white/85 shadow-[0_20px_45px_rgba(15,23,42,0.08)] p-5 sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-500 hover:bg-slate-100"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
        <span className="inline-flex items-center gap-2 px-3 py-2 rounded-full bg-purple-100/80 text-purple-700 text-[0.8rem] font-bold">
          {editingNote ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {action} note
        </span>
        <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight pr-8">
          {editingNote ? 'Update your sticky note' : 'Pin a new sticky note to your board'}
        </h1>

        <form onSubmit={handleSubmit} className="mt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-[18px]">
            <div className="sm:col-span-2">
              <label htmlFor="note-title" className={labelCls}>
                Title
              </label>
              <input id="note-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="e.g. Save ₹10,000 this month" className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="note-content" className={labelCls}>
                Note
              </label>
              <textarea
                id="note-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your note here…"
                className={`${inputCls} min-h-[150px] sm:min-h-[180px] resize-y text-[1.06rem] leading-relaxed`}
                style={kalam}
              />
            </div>

            <div>
              <span className={labelCls}>Color</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(Object.keys(paper) as NoteColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    title={paper[c].label}
                    aria-label={paper[c].label}
                    aria-pressed={color === c}
                    className={`w-8 h-8 rounded-lg border-2 flex items-center justify-center transition-transform ${
                      color === c ? 'scale-110 border-slate-700 shadow-md' : 'border-transparent hover:scale-105'
                    }`}
                    style={{ background: paper[c].paper }}
                  >
                    {color === c && <Check className="w-4 h-4 text-slate-800" />}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="note-category" className={labelCls}>
                Category
              </label>
              <select id="note-category" value={category} onChange={(e) => setCategory(e.target.value as NoteCategory)} className={`${inputCls} cursor-pointer`}>
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="note-priority" className={labelCls}>
                Priority
              </label>
              <select id="note-priority" value={priority} onChange={(e) => setPriority(e.target.value as NotePriority)} className={`${inputCls} cursor-pointer`}>
                {priorities.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="note-date" className={labelCls}>
                Date
              </label>
              <input id="note-date" type="date" value={reminderDate} onChange={(e) => setReminderDate(e.target.value)} className={inputCls} />
            </div>

            <label className="sm:col-span-2 block cursor-pointer">
              <span className={labelCls}>Pin on board</span>
              <span className="flex items-center gap-3 min-h-[56px] px-4 rounded-2xl bg-white/85 border border-slate-200 text-slate-700">
                <input type="checkbox" checked={isPinned} onChange={(e) => setIsPinned(e.target.checked)} className="w-[18px] h-[18px] accent-purple-600" />
                Keep this note at the top of the board
              </span>
            </label>
          </div>

          <div className="mt-6 flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[52px] px-5 rounded-2xl bg-white/80 border border-slate-200 text-slate-700 font-extrabold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl text-white font-extrabold bg-gradient-to-r from-blue-600 to-purple-600 shadow-[0_16px_28px_rgba(79,70,229,0.22)] disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Saving…' : 'Save Note'}
            </button>
          </div>
        </form>
      </section>

      {/* Live preview */}
      <aside
        className="relative overflow-hidden rounded-3xl border border-white/40 p-5 sm:p-6"
        style={{
          background:
            'linear-gradient(rgba(129,140,248,.09) 1.4px, transparent 1.4px), linear-gradient(90deg, rgba(129,140,248,.09) 1.4px, transparent 1.4px), rgba(255,255,255,.45)',
          backgroundSize: '30px 30px',
        }}
      >
        <div className="mb-5">
          <div className="inline-flex items-center gap-2 text-slate-600 text-[0.86rem] font-extrabold uppercase tracking-[0.03em]">
            <span className="w-2 h-2 rounded-full bg-purple-400" /> Live preview
          </div>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">How your note will look on the board.</p>
        </div>
        <div className="pt-2 pb-1 px-1">
          <StickyPreview title={title} content={content} color={color} category={category} priority={priority} date={reminderDate} pinned={isPinned} />
        </div>
      </aside>
    </div>
  );

  const bg = 'bg-gradient-to-br from-[#eff6ff] via-[#faf5ff] to-[#fdf2f8]';

  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={(o) => !o && onClose()}>
        <DrawerContent className={`${bg} max-h-[94vh]`}>
          <DrawerTitle className="sr-only">{action} note</DrawerTitle>
          <DrawerDescription className="sr-only">Write a sticky note for your board</DrawerDescription>
          <div className="overflow-y-auto pb-[env(safe-area-inset-bottom)]">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={`${bg} p-0 sm:p-0 gap-0 sm:max-w-5xl max-h-[92vh] overflow-y-auto border-white/60 [&>button:last-child]:hidden`}>
        <DialogTitle className="sr-only">{action} note</DialogTitle>
        <DialogDescription className="sr-only">Write a sticky note for your board</DialogDescription>
        {body}
      </DialogContent>
    </Dialog>
  );
}
