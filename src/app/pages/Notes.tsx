import { useEffect, useMemo, useState } from 'react';
import { useData, Note, NoteCategory } from '../context/DataContext';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Search, X, StickyNote } from 'lucide-react';
import { NoteCard } from '../components/NoteCard';
import { NoteModal } from '../components/NoteModal';
import { NoteView } from '../components/NoteView';
import { Button } from '../components/ui/button';

type FilterType = 'all' | NoteCategory;

/** Glass panel used by the template's .toolbar / .board-shell / hero cards. */
const glass =
  'rounded-3xl sm:rounded-[28px] border border-white/40 bg-white/[0.78] backdrop-blur-[18px] shadow-[0_20px_45px_rgba(15,23,42,0.08)]';

const filters: { value: FilterType; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'important', label: 'Important' },
  { value: 'goals', label: 'Goals' },
  { value: 'reminder', label: 'Reminder' },
  { value: 'ideas', label: 'Ideas' },
  { value: 'archived', label: 'Archived' },
];

const gridCls = 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-6';

function SectionHead({ title, copy }: { title: string; copy: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-3.5">
      <h2 className="inline-flex items-center gap-2.5 text-slate-600 text-[0.85rem] sm:text-[0.92rem] font-extrabold uppercase tracking-[0.03em]">
        <span className="w-2 h-2 rounded-full bg-purple-400" />
        {title}
      </h2>
      <p className="hidden sm:block text-slate-500 text-[0.92rem]">{copy}</p>
    </div>
  );
}

export function Notes() {
  const { notes, refreshNotes } = useData();

  useEffect(() => {
    refreshNotes().catch(() => {});
  }, [refreshNotes]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | undefined>(undefined);
  const [viewingId, setViewingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const count = (c: NoteCategory) => notes.filter((n) => n.category === c).length;
    return {
      total: notes.length,
      pinned: notes.filter((n) => n.isPinned).length,
      archived: count('archived'),
      important: count('important'),
      goals: count('goals'),
      reminder: count('reminder'),
      ideas: count('ideas'),
    };
  }, [notes]);

  const query = searchQuery.trim().toLowerCase();
  const filteredNotes = notes.filter((note) => {
    const matchesSearch = note.title.toLowerCase().includes(query) || note.content.toLowerCase().includes(query);
    const matchesFilter = activeFilter === 'all' || note.category === activeFilter;
    return matchesSearch && matchesFilter;
  });

  const pinnedNotes = filteredNotes.filter((n) => n.isPinned);
  const unpinnedNotes = filteredNotes.filter((n) => !n.isPinned);

  const handleEditNote = (note: Note) => {
    setEditingNote(note);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingNote(undefined);
  };

  const primaryStats = [
    { label: 'Total notes', value: stats.total, cls: 'from-blue-600 to-purple-600' },
    { label: 'Pinned', value: stats.pinned, cls: 'from-purple-600 to-pink-600' },
    { label: 'Archived', value: stats.archived, cls: 'from-slate-600 to-slate-800' },
  ];
  const categoryStats = [
    { label: 'Important', value: stats.important, dot: 'bg-red-400' },
    { label: 'Goals', value: stats.goals, dot: 'bg-green-400' },
    { label: 'Reminder', value: stats.reminder, dot: 'bg-yellow-400' },
    { label: 'Ideas', value: stats.ideas, dot: 'bg-blue-400' },
  ];

  return (
    <div className="min-w-0">
      {/* Hero + stats */}
      <motion.section
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="grid lg:grid-cols-[1.25fr_1fr] gap-4 sm:gap-6 mb-4 sm:mb-6"
      >
        <div className={`${glass} p-5 sm:p-7 flex flex-col justify-center`}>
          <span className="self-start inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-purple-100/80 text-purple-700 text-[0.78rem] font-bold">
            <StickyNote className="w-4 h-4" />
            Sticky board
          </span>
          <h1
            className="mt-3 text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent"
            style={{ fontFamily: 'Outfit, sans-serif' }}
          >
            My Notes
          </h1>
          <p className="mt-2 text-slate-600 text-sm sm:text-base leading-relaxed">
            Your reminders, ideas &amp; financial goals, pinned to one board.
          </p>
        </div>

        <div className={`${glass} p-4 sm:p-6`}>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {primaryStats.map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/80 border border-slate-200/80 px-3 py-3 sm:px-4 sm:py-4 min-w-0">
                <div className={`text-2xl sm:text-3xl font-extrabold bg-gradient-to-r ${s.cls} bg-clip-text text-transparent`}>{s.value}</div>
                <div className="mt-0.5 text-[0.7rem] sm:text-[0.78rem] font-bold uppercase tracking-[0.03em] text-slate-500 truncate">{s.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 sm:mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
            {categoryStats.map((s) => (
              <div key={s.label} className="flex items-center justify-between gap-2 rounded-xl bg-white/60 border border-slate-200/70 px-3 py-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 text-[0.78rem] font-semibold text-slate-600 truncate">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${s.dot}`} />
                  {s.label}
                </span>
                <span className="text-sm font-extrabold text-slate-800">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Toolbar: search + category tabs */}
      <section className={`${glass} p-4 sm:p-5 mb-4 sm:mb-6 overflow-hidden`}>
        <label className="flex items-center gap-2.5 min-h-[50px] sm:min-h-[54px] px-4 rounded-[18px] bg-white/[0.84] border border-slate-200/90 focus-within:border-purple-400 focus-within:ring-4 focus-within:ring-purple-500/10" aria-label="Search notes">
          <Search className="w-[18px] h-[18px] text-slate-500 shrink-0" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes, ideas, reminders..."
            className="w-full min-w-0 bg-transparent border-0 outline-none text-slate-900 placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery && (
            <button type="button" onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-700 transition-colors" aria-label="Clear search">
              <X className="w-5 h-5" />
            </button>
          )}
        </label>

        <div className="flex gap-2.5 mt-4 overflow-x-auto sm:flex-wrap -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setActiveFilter(filter.value)}
              aria-pressed={activeFilter === filter.value}
              className={`shrink-0 whitespace-nowrap px-4 py-2.5 rounded-full text-[0.88rem] font-semibold border transition-all duration-200 ${
                activeFilter === filter.value
                  ? 'text-white border-transparent bg-gradient-to-br from-blue-500 to-purple-600 shadow-[0_10px_21px_rgba(99,102,241,0.24)]'
                  : 'text-slate-600 border-violet-200 bg-white/60 hover:bg-white'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      {/* Board */}
      <section
        className="relative overflow-hidden rounded-3xl sm:rounded-[28px] border border-white/40 backdrop-blur-[18px] shadow-[0_20px_45px_rgba(15,23,42,0.08)] p-3.5 pt-5 sm:p-[30px]"
        style={{
          background:
            'linear-gradient(rgba(129,140,248,.09) 1.4px, transparent 1.4px), linear-gradient(90deg, rgba(129,140,248,.09) 1.4px, transparent 1.4px), rgba(255,255,255,.45)',
          backgroundSize: '30px 30px',
        }}
      >
        {/* Dot overlay (template .board-shell::after) */}
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(147,197,253,.16) 1px, transparent 1.5px), radial-gradient(circle, rgba(216,180,254,.16) 1px, transparent 1.5px)',
            backgroundSize: '30px 30px, 30px 30px',
            backgroundPosition: '15px 15px, 0 0',
          }}
        />

        <div className="relative z-[1]">
          {filteredNotes.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-5 py-14 sm:py-[68px] text-center rounded-3xl bg-white/[0.64] border border-dashed border-slate-400/50 text-slate-500 font-bold"
            >
              {query || activeFilter !== 'all'
                ? 'No notes match this search or filter.'
                : 'No notes found yet. Start with one idea, one reminder, or one goal.'}
            </motion.div>
          ) : (
            <>
              {pinnedNotes.length > 0 && (
                <div className={unpinnedNotes.length > 0 ? 'mb-7' : ''}>
                  <SectionHead title="Pinned Notes" copy="The notes you wanted to keep front and center." />
                  <div className={gridCls}>
                    <AnimatePresence>
                      {pinnedNotes.map((note, index) => (
                        <NoteCard key={note.id} note={note} onEdit={handleEditNote} onOpen={(n) => setViewingId(n.id)} index={index} />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {unpinnedNotes.length > 0 && (
                <div>
                  <SectionHead title="All Notes" copy="Everything else on your sticky wall." />
                  <div className={gridCls}>
                    <AnimatePresence>
                      {unpinnedNotes.map((note, index) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          onEdit={handleEditNote}
                          onOpen={(n) => setViewingId(n.id)}
                          index={index + pinnedNotes.length}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Floating Add Button */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.3, type: 'spring', stiffness: 260, damping: 20 }}
        className="fixed right-4 md:right-6 z-40 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-8"
      >
        <Button
          onClick={() => setIsModalOpen(true)}
          aria-label="Create note"
          className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-[0_20px_34px_rgba(124,58,237,0.32)] transition-all"
        >
          <Plus className="w-7 h-7 md:w-8 md:h-8" />
        </Button>
      </motion.div>

      {/* Full note view */}
      <NoteView
        noteId={viewingId}
        onClose={() => setViewingId(null)}
        onEdit={(n) => {
          setViewingId(null);
          handleEditNote(n);
        }}
      />

      {/* Note Modal */}
      <NoteModal isOpen={isModalOpen} onClose={handleCloseModal} editingNote={editingNote} />
    </div>
  );
}
