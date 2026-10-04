import { useState } from 'react';
import { motion } from 'motion/react';
import { Note, useData } from '../context/DataContext';
import { Pencil, Trash2, Archive, Star, Pin, Calendar } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { toast } from 'sonner';
import { errorMessage } from '../lib/api';

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  index: number;
}

const colorStyles = {
  yellow: {
    bg: 'bg-gradient-to-br from-yellow-200 via-yellow-300 to-yellow-200',
    border: 'border-yellow-400/30',
    text: 'text-gray-800',
    shadow: 'shadow-yellow-500/30',
    pin: 'from-yellow-600 to-yellow-700',
  },
  pink: {
    bg: 'bg-gradient-to-br from-pink-200 via-pink-300 to-pink-200',
    border: 'border-pink-400/30',
    text: 'text-gray-800',
    shadow: 'shadow-pink-500/30',
    pin: 'from-pink-600 to-pink-700',
  },
  blue: {
    bg: 'bg-gradient-to-br from-blue-200 via-blue-300 to-blue-200',
    border: 'border-blue-400/30',
    text: 'text-gray-800',
    shadow: 'shadow-blue-500/30',
    pin: 'from-blue-600 to-blue-700',
  },
  green: {
    bg: 'bg-gradient-to-br from-green-200 via-green-300 to-green-200',
    border: 'border-green-400/30',
    text: 'text-gray-800',
    shadow: 'shadow-green-500/30',
    pin: 'from-green-600 to-green-700',
  },
  purple: {
    bg: 'bg-gradient-to-br from-purple-200 via-purple-300 to-purple-200',
    border: 'border-purple-400/30',
    text: 'text-gray-800',
    shadow: 'shadow-purple-500/30',
    pin: 'from-purple-600 to-purple-700',
  },
  red: {
    bg: 'bg-gradient-to-br from-red-200 via-red-300 to-red-200',
    border: 'border-red-400/30',
    text: 'text-gray-800',
    shadow: 'shadow-red-500/30',
    pin: 'from-red-600 to-red-700',
  },
};

const priorityBadges = {
  low: { label: 'Low', color: 'bg-green-500/80' },
  medium: { label: 'Med', color: 'bg-yellow-500/80' },
  high: { label: 'High', color: 'bg-red-500/80' },
};

export function NoteCard({ note, onEdit, index }: NoteCardProps) {
  const { deleteNote, toggleNotePin, toggleNoteArchive } = useData();
  const [showActions, setShowActions] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const style = colorStyles[note.color] ?? colorStyles.blue;
  const priorityBadge = priorityBadges[note.priority] ?? priorityBadges.medium;
  const isArchived = note.category === 'archived';

  const handleDelete = async () => {
    setShowDeleteDialog(false);
    try {
      await deleteNote(note.id);
      toast.success('Note deleted');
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
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.8, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.8, rotate: -10 }}
        transition={{
          delay: index * 0.05,
          type: 'spring',
          stiffness: 260,
          damping: 20,
        }}
        whileHover={{
          scale: 1.05,
          rotate: 0,
          zIndex: 10,
          transition: { duration: 0.2 }
        }}
        onHoverStart={() => setShowActions(true)}
        onHoverEnd={() => setShowActions(false)}
        className="relative group cursor-pointer"
        style={{ rotate: `${note.rotation}deg` }}
      >
        {/* Push Pin */}
        <motion.div
          className="absolute -top-3 left-1/2 transform -translate-x-1/2 z-10"
          animate={{ rotate: showActions ? 15 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className={`w-6 h-6 rounded-full bg-gradient-to-br ${style.pin} shadow-lg flex items-center justify-center`}>
            <div className="w-2 h-2 rounded-full bg-white/30" />
          </div>
          <div className={`w-1 h-3 mx-auto bg-gradient-to-b ${style.pin} opacity-60`} />
        </motion.div>

        {/* Sticky Note */}
        <div
          className={`${style.bg} ${style.border} border-2 rounded-sm p-6 pt-8 min-h-[200px] shadow-xl ${style.shadow} transition-shadow relative overflow-hidden`}
        >
          {/* Subtle Paper Texture */}
          <div className="absolute inset-0 opacity-10" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='4' height='4'%3E%3Cpath d='M0 0h1v1H0zm2 2h1v1H2z' fill='%23000000' fill-opacity='0.1'/%3E%3C/svg%3E")`
          }} />

          {/* Content */}
          <div className="relative z-10">
            {/* Badges Row */}
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span className={`${priorityBadge.color} text-white text-xs px-2 py-0.5 rounded-full font-medium`}>
                {priorityBadge.label}
              </span>
              {note.isPinned && (
                <div className="w-4 h-4 text-gray-700">
                  <Pin className="w-4 h-4 fill-current" />
                </div>
              )}
              {note.reminderDate && (
                <div className="flex items-center gap-1 text-xs text-gray-700 bg-white/40 px-2 py-0.5 rounded-full">
                  <Calendar className="w-3 h-3" />
                  <span>{formatDate(note.reminderDate)}</span>
                </div>
              )}
            </div>

            {/* Title */}
            <h3
              className={`${style.text} font-bold text-lg mb-2 line-clamp-2`}
              style={{ fontFamily: 'Caveat, cursive', fontSize: '1.5rem', lineHeight: '1.3' }}
            >
              {note.title}
            </h3>

            {/* Content Preview */}
            <p
              className={`${style.text} text-sm line-clamp-4 opacity-80`}
              style={{ fontFamily: 'Caveat, cursive', fontSize: '1.1rem', lineHeight: '1.4' }}
            >
              {note.content}
            </p>

            {/* Created Date */}
            <div className="mt-4 text-xs text-gray-600 opacity-60" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              {formatDate(note.createdAt)}
            </div>
          </div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: showActions ? 1 : 0, y: showActions ? 0 : 10 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-4 right-4 flex gap-2"
          >
            <button
              onClick={() => onEdit(note)}
              className="w-8 h-8 rounded-full bg-gray-800/90 hover:bg-gray-900 flex items-center justify-center shadow-lg transition-all hover:scale-110"
              title="Edit"
            >
              <Pencil className="w-4 h-4 text-white" />
            </button>
            <button
              onClick={handleTogglePinned}
              className={`w-8 h-8 rounded-full ${note.isPinned ? 'bg-purple-600 text-white' : 'bg-gray-800/90 text-white'} hover:bg-purple-600 hover:text-white flex items-center justify-center shadow-lg transition-all hover:scale-110`}
              title={note.isPinned ? 'Unpin' : 'Pin'}
            >
              <Star className={`w-4 h-4 ${note.isPinned ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={handleArchive}
              className="w-8 h-8 rounded-full bg-gray-800/90 hover:bg-gray-900 flex items-center justify-center shadow-lg transition-all hover:scale-110"
              title={isArchived ? 'Unarchive' : 'Archive'}
            >
              <Archive className="w-4 h-4 text-white" />
            </button>
            <button
              onClick={() => setShowDeleteDialog(true)}
              className="w-8 h-8 rounded-full bg-gray-800/90 hover:bg-red-500 flex items-center justify-center shadow-lg transition-all hover:scale-110 group/delete"
              title="Delete"
            >
              <Trash2 className="w-4 h-4 text-white" />
            </button>
          </motion.div>
        </div>
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="bg-white border-purple-200">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gray-900" style={{ fontFamily: 'Outfit, sans-serif' }}>
              Delete this note?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-gray-600" style={{ fontFamily: 'DM Sans, sans-serif' }}>
              The note will be removed from your notes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white text-gray-700 hover:bg-purple-50 border-purple-200">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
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
