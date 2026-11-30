import { useState } from 'react';
import { Pencil, Pin, Archive, ArchiveRestore, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Note, useData } from '../context/DataContext';
import { errorMessage } from '../lib/api';
import { StickyPreview } from './NoteModal';
import { useIsMobile } from './ui/use-mobile';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from './ui/drawer';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';

interface Props {
  noteId: string | null;
  onClose: () => void;
  onEdit: (note: Note) => void;
}

function Action({
  icon: Icon,
  label,
  onClick,
  tone,
  active = false,
}: {
  icon: typeof Pin;
  label: string;
  onClick: () => void;
  tone: string;
  active?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} className="group flex flex-col items-center gap-1.5 w-16" aria-label={label}>
      <span
        className={`w-12 h-12 rounded-full flex items-center justify-center shadow-md ring-1 ring-black/5 transition-transform group-hover:-translate-y-0.5 group-active:scale-95 ${
          active ? 'bg-purple-600 text-white' : `bg-white ${tone}`
        }`}
      >
        <Icon className={`w-5 h-5 ${active ? 'fill-current' : ''}`} strokeWidth={2.25} />
      </span>
      <span className="text-xs font-semibold text-slate-700">{label}</span>
    </button>
  );
}

/** Full view of one note (like the backend's note popup) with edit / pin / archive / delete. */
export function NoteView({ noteId, onClose, onEdit }: Props) {
  const { notes, deleteNote, toggleNotePin, toggleNoteArchive } = useData();
  const isMobile = useIsMobile();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const note = notes.find((n) => n.id === noteId) ?? null;
  const open = !!note;
  const archived = note?.category === 'archived';

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      toast.success(ok);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const body = note && (
    <div
      className="relative px-5 pt-14 sm:pt-10 pb-6 sm:px-8"
      style={{
        background:
          'linear-gradient(rgba(129,140,248,.09) 1.4px, transparent 1.4px), linear-gradient(90deg, rgba(129,140,248,.09) 1.4px, transparent 1.4px), linear-gradient(135deg,#eff6ff,#faf5ff 52%,#fdf2f8)',
        backgroundSize: '30px 30px, 30px 30px, auto',
      }}
    >
      <button type="button" onClick={onClose} className="absolute top-3 right-3 z-10 p-2 rounded-xl bg-white/70 text-slate-600 hover:bg-white" aria-label="Close">
        <X className="w-5 h-5" />
      </button>

      <div className="max-w-md mx-auto">
        {archived && (
          <span className="inline-flex mb-3 px-2.5 py-1 rounded-full bg-slate-200 text-slate-700 text-xs font-bold">Archived</span>
        )}
        <StickyPreview
          title={note.title}
          content={note.content}
          color={note.color}
          category={archived ? 'ideas' : note.category}
          priority={note.priority}
          date={(note.reminderDate || note.createdAt || '').slice(0, 10)}
          pinned={note.isPinned}
        />

        <div className="mt-7 flex items-start justify-center gap-3">
          <Action icon={Pencil} label="Edit" tone="text-blue-600" onClick={() => onEdit(note)} />
          <Action
            icon={Pin}
            label={note.isPinned ? 'Pinned' : 'Pin'}
            tone="text-purple-600"
            active={note.isPinned}
            onClick={() => run(async () => (await toggleNotePin(note.id)), note.isPinned ? 'Note unpinned' : 'Note pinned')}
          />
          <Action
            icon={archived ? ArchiveRestore : Archive}
            label={archived ? 'Restore' : 'Archive'}
            tone="text-amber-600"
            onClick={() => run(() => toggleNoteArchive(note.id), archived ? 'Note restored' : 'Note archived')}
          />
          <Action icon={Trash2} label="Delete" tone="text-red-600" onClick={() => setConfirmDelete(true)} />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {isMobile ? (
        <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
          <DrawerContent className="bg-[#f5f3ff] max-h-[94vh]">
            <DrawerTitle className="sr-only">{note?.title ?? 'Note'}</DrawerTitle>
            <DrawerDescription className="sr-only">Note details and actions</DrawerDescription>
            <div className="overflow-y-auto pb-[env(safe-area-inset-bottom)]">{body}</div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
          <DialogContent className="p-0 sm:p-0 gap-0 overflow-hidden sm:max-w-xl border-white/60 [&>button:last-child]:hidden">
            <DialogTitle className="sr-only">{note?.title ?? 'Note'}</DialogTitle>
            <DialogDescription className="sr-only">Note details and actions</DialogDescription>
            {body}
          </DialogContent>
        </Dialog>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this note?</AlertDialogTitle>
            <AlertDialogDescription>“{note?.title}” will be removed from your board.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!note) return;
                const id = note.id;
                setConfirmDelete(false);
                onClose();
                run(() => deleteNote(id), 'Note deleted');
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
