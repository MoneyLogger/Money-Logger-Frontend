import { CSSProperties, useState } from 'react';
import { motion } from 'motion/react';
import { Note, useData } from '../context/DataContext';
import { Pencil, Trash2, Archive, Star, Pin, Calendar, CloudOff } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { toast } from 'sonner';
import { errorMessage } from '../lib/api';
import { paper } from './NoteModal';

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  /** Opens the full note view. */
  onOpen: (note: Note) => void;
  index: number;
}

/** Priority badges from the Django sticky note (.priority-high / -med / -low). */
const priorityBadges = {
  high: { label: 'High', cls: 'bg-[#ff4f59] text-white' },
  medium: { label: 'Medium', cls: 'bg-[#eab308] text-[#422006]' },
  low: { label: 'Low', cls: 'bg-[#22c55e] text-white' },
};

const categoryLabels: Record<Note['category'], string> = {
  important: 'Important',
  goals: 'Goals',
  reminder: 'Reminder',
  ideas: 'Ideas',
  archived: 'Archived',
};

/** Same tilt cycle as the template: {% cycle '-1.1deg' '1.2deg' '-.8deg' '.9deg' %}. */
const tilts = [-1.1, 1.2, -0.8, 0.9];

const kalam: CSSProperties = { fontFamily: "'Kalam', cursive" };

const chipCls =
  'inline-flex items-center justify-center gap-1 min-h-[22px] sm:min-h-[24px] px-2 sm:px-2.5 rounded-full text-[0.66rem] sm:text-[0.72rem] font-extrabold';
const softChipCls = `${chipCls} text-zinc-700 bg-white/50 border border-white/40`;

const actionCls =
  'w-[34px] h-[34px] grid place-items-center rounded-full text-white shadow-[0_8px_14px_rgba(15,23,42,0.18)] transition-transform hover:scale-110';

export function NoteCard({ note, onEdit, onOpen, index }: NoteCardProps) {
  const { deleteNote, toggleNotePin, toggleNoteArchive } = useData();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const c = paper[note.color] ?? paper.yellow;
  const priorityBadge = priorityBadges[note.priority] ?? priorityBadges.medium;
  const isArchived = note.category === 'archived';
  const tilt = tilts[index % tilts.length];

  const handleDelete = async () => {
    setShowDeleteDialog(false);
    try {
      await deleteNote(note.id);
      toast.success(note.pendingSync ? 'Offline note discarded' : 'Note deleted');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleTogglePinned = async () => {
    try {
      const pinned = await toggleNotePin(note.id);
      toast.success(pinned ? 'Note pinned' : 'Note unpinned');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleArchive = async () => {
    try {
      const archived = await toggleNoteArchive(note.id);
      toast.success(archived ? 'Note archived' : 'Note restored to Ideas');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const noteDate = formatDate(note.reminderDate || note.createdAt);

  return (
    <>
      <motion.article
        initial={{ opacity: 0, scale: 0.9, y: 20, rotate: tilt }}
        animate={{ opacity: 1, scale: 1, y: 0, rotate: tilt }}
        exit={{ opacity: 0, scale: 0.85, rotate: -8 }}
        transition={{
          delay: Math.min(index, 12) * 0.04,
          type: 'spring',
          stiffness: 260,
          damping: 22,
        }}
        whileHover={{ rotate: 0, y: -4, zIndex: 10, transition: { duration: 0.18 } }}
        onClick={() => onOpen(note)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen(note))}
        aria-label={`Open note ${note.title}`}
        className="group relative cursor-pointer flex flex-col overflow-hidden h-[200px] sm:h-[250px] lg:h-[270px] rounded-lg border pt-[22px] px-4 pb-4 sm:pt-[30px] sm:px-6 sm:pb-5 md:pr-[54px] shadow-[0_14px_26px_var(--note-shadow),0_10px_24px_rgba(15,23,42,0.08)] hover:shadow-[0_22px_34px_rgba(15,23,42,0.16)] transition-shadow outline-none focus-visible:ring-4 focus-visible:ring-purple-400/50"
        style={
          {
            '--note-shadow': `color-mix(in srgb, ${c.edge} 18%, transparent)`,
            borderColor: `color-mix(in srgb, ${c.edge} 72%, white 28%)`,
            background: `radial-gradient(circle at top right, rgba(255,255,255,.34), transparent 46%), linear-gradient(135deg, color-mix(in srgb, ${c.paper} 94%, white 6%), color-mix(in srgb, ${c.paper} 84%, white 16%))`,
          } as CSSProperties
        }
      >
        {/* Round push pin (pinned notes only, like the template) */}
        {note.isPinned && (
          <span
            aria-hidden
            className="absolute top-1.5 left-1/2 -translate-x-1/2 w-5 h-5 sm:w-6 sm:h-6 rounded-full"
            style={{ background: c.pin, boxShadow: `0 3px 0 ${c.pinShadow}, 0 8px 16px rgba(15,23,42,.18)` }}
          >
            <span className="absolute left-[6px] top-[5px] sm:left-2 sm:top-1.5 w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-white/30" />
          </span>
        )}

        {/* Top row: priority, pin icon, date chip, state chips */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-h-[22px] sm:min-h-[24px] mb-2 sm:mb-3 shrink-0 max-h-[50px] overflow-hidden">
          <span className={`${chipCls} ${priorityBadge.cls}`}>{priorityBadge.label}</span>
          {note.isPinned && <Pin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700 fill-current" aria-label="Pinned" />}
          {note.isPinned && noteDate && (
            <span className={`${softChipCls} hidden sm:inline-flex`}>
              <Calendar className="w-3 h-3" />
              {noteDate}
            </span>
          )}
          {isArchived && (
            <span className={`${softChipCls} !text-purple-800`}>
              <Archive className="w-3 h-3" />
              Archived
            </span>
          )}
          {note.pendingSync && (
            <span
              className={`${chipCls} ${note.pendingSync === 'failed' ? 'bg-red-100 text-red-700' : 'bg-white/70 text-amber-800 border border-amber-200'}`}
              title={note.syncError || 'Saved on this device. It will sync automatically.'}
            >
              <CloudOff className="w-3 h-3" />
              {note.pendingSync === 'failed' ? 'Not synced' : 'Offline'}
            </span>
          )}
        </div>

        {/* Category */}
        <div className="shrink-0 mb-1 sm:mb-2 text-slate-600 text-[0.66rem] sm:text-[0.76rem] font-extrabold uppercase tracking-[0.04em] truncate">
          {categoryLabels[note.category] ?? note.category}
        </div>

        {/* Title */}
        <h3 className="shrink-0 mb-1.5 sm:mb-2.5 text-slate-900 font-bold text-[1.05rem] sm:text-[1.35rem] leading-[1.2] line-clamp-2 break-words" style={kalam}>
          {note.title}
        </h3>

        {/* Content (clamped to the remaining space) */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <p
            className="text-slate-700 text-[0.85rem] sm:text-[0.98rem] leading-[1.55] sm:leading-[1.65] whitespace-pre-line break-words line-clamp-2 sm:line-clamp-3"
            style={kalam}
          >
            {note.content || 'No extra details yet.'}
          </p>
        </div>

        {/* Date */}
        <p className="shrink-0 mt-2 sm:mt-3 text-slate-500 text-[0.74rem] sm:text-[0.82rem] font-bold">{noteDate}</p>

        {/* Desktop hover actions (vertical strip on the right, like the template) */}
        <div
          className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden md:flex flex-col items-center gap-1.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit(note);
            }}
            className={`${actionCls} bg-[rgba(38,49,61,0.96)]`}
            title="Edit"
            aria-label="Edit note"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePinned();
            }}
            className={`${actionCls} bg-[#8a22f5]`}
            title={note.isPinned ? 'Unpin' : 'Pin'}
            aria-label={note.isPinned ? 'Unpin note' : 'Pin note'}
          >
            <Star className={`w-4 h-4 ${note.isPinned ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleArchive();
            }}
            className={`${actionCls} ${isArchived ? 'bg-[#8a22f5]' : 'bg-[rgba(38,49,61,0.96)]'}`}
            title={isArchived ? 'Unarchive' : 'Archive'}
            aria-label={isArchived ? 'Unarchive note' : 'Archive note'}
          >
            <Archive className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowDeleteDialog(true);
            }}
            className={`${actionCls} bg-[rgba(38,49,61,0.96)] hover:bg-red-500`}
            title="Delete"
            aria-label="Delete note"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </motion.article>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white border-purple-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gray-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
              Delete Note?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              Are you sure you want to delete "{note.title}"? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white text-gray-700 hover:bg-purple-50 border-purple-200">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
