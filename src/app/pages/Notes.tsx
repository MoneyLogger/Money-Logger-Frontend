import { useEffect, useState } from 'react';
import { useData, Note, NoteCategory } from '../context/DataContext';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, X } from 'lucide-react';
import { NoteCard } from '../components/NoteCard';
import { NoteModal } from '../components/NoteModal';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

type FilterType = 'all' | NoteCategory;

export function Notes() {
  const { notes, refreshNotes } = useData();

  useEffect(() => {
    refreshNotes().catch(() => {});
  }, [refreshNotes]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | undefined>(undefined);

  const filters: { value: FilterType; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'important', label: 'Important' },
    { value: 'goals', label: 'Goals' },
    { value: 'reminder', label: 'Reminder' },
    { value: 'ideas', label: 'Ideas' },
    { value: 'archived', label: 'Archived' },
  ];

  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = activeFilter === 'all' || note.category === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const pinnedNotes = filteredNotes.filter(n => n.isPinned);
  const unpinnedNotes = filteredNotes.filter(n => !n.isPinned);

  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingNote(undefined);
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header Section */}
      <div className="mb-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="text-5xl font-bold mb-2 bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent" style={{ fontFamily: 'Outfit, sans-serif' }}>
            My Notes
          </h1>
          <p className="text-gray-600 text-lg" style={{ fontFamily: 'DM Sans, sans-serif' }}>
            Your reminders, ideas & financial goals
          </p>
        </motion.div>

        {/* Search and Filters */}
        <div className="mt-6 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              type="text"
              placeholder="Search notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-12 pr-10 h-12 bg-white/70 border-purple-200 text-gray-900 placeholder:text-gray-400 backdrop-blur-sm shadow-sm focus:border-purple-400 focus:ring-purple-400"
              style={{ fontFamily: 'DM Sans, sans-serif' }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Filter Chips */}
          <div className="flex gap-2 flex-wrap">
            {filters.map(filter => (
              <motion.button
                key={filter.value}
                onClick={() => setActiveFilter(filter.value)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  activeFilter === filter.value
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                    : 'bg-white/70 text-gray-600 hover:bg-white border border-purple-200'
                }`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                style={{ fontFamily: 'DM Sans, sans-serif' }}
              >
                {filter.label}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Notes Wall */}
      <div className="relative">
        {/* Soft Background Glow */}
        <div className="absolute inset-0 -mx-4 sm:-mx-6 lg:-mx-8 -mt-4 rounded-3xl bg-gradient-to-br from-blue-100 via-purple-100 to-pink-100 opacity-60 blur-3xl" />

        <div className="relative p-8 rounded-3xl border border-white/40 bg-gradient-to-br from-white/90 via-blue-50/50 to-purple-50/50 backdrop-blur-xl shadow-2xl overflow-hidden">
          {/* Subtle Pattern Overlay */}
          <div className="absolute inset-0 opacity-5" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%234f46e5' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
          }} />

          {filteredNotes.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-20"
            >
              <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                <Search className="w-12 h-12 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-2" style={{ fontFamily: 'Outfit, sans-serif' }}>
                {searchQuery ? 'No notes found' : 'No notes yet'}
              </h3>
              <p className="text-gray-600" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                {searchQuery ? 'Try a different search term' : 'Click the + button to create your first note'}
              </p>
            </motion.div>
          ) : (
            <div className="space-y-8">
              {/* Pinned Notes */}
              {pinnedNotes.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-600 mb-4 flex items-center gap-2" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                    <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
                    PINNED
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    <AnimatePresence>
                      {pinnedNotes.map((note, index) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          onEdit={handleEditNote}
                          index={index}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {/* Other Notes */}
              {unpinnedNotes.length > 0 && (
                <div>
                  {pinnedNotes.length > 0 && (
                    <h3 className="text-sm font-semibold text-gray-600 mb-4" style={{ fontFamily: 'DM Sans, sans-serif' }}>
                      ALL NOTES
                    </h3>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    <AnimatePresence>
                      {unpinnedNotes.map((note, index) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          onEdit={handleEditNote}
                          index={index + pinnedNotes.length}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating Add Button */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, type: 'spring', stiffness: 260, damping: 20 }}
        className="fixed bottom-24 md:bottom-8 right-6 z-50"
      >
        <Button
          onClick={() => setIsModalOpen(true)}
          className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-2xl shadow-purple-500/50 hover:shadow-purple-500/70 transition-all"
        >
          <Plus className="w-8 h-8" />
        </Button>
      </motion.div>

      {/* Note Modal */}
      <NoteModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        editingNote={editingNote}
      />
    </div>
  );
}
