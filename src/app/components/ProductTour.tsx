import { useCallback, useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/**
 * Guided tour of the app. Each step points at an element marked with
 * `data-tour="<id>"`. A step lists several ids so the same tour works on
 * desktop (header tabs) and mobile (bottom bar / "More"); the first one that
 * is visible wins. If none is visible the card is shown in the middle.
 */
interface TourStep {
  targets?: string[];
  title: string;
  body: string;
}

const STEPS: TourStep[] = [
  {
    title: 'Welcome to Money Logger 👋',
    body: 'A quick 1-minute tour of what you can do here. You can skip it any time and replay it later with the compass button at the top.',
  },
  {
    targets: ['add', 'add-mobile'],
    title: 'Add a transaction',
    body: 'Log income or an expense in a few taps. Amounts are kept exact to the paise, and it works even without internet.',
  },
  {
    targets: ['summary'],
    title: 'Your money at a glance',
    body: 'Total income, total expense and your net balance, updated instantly as you add entries.',
  },
  {
    targets: ['nav-/survival'],
    title: 'Survival',
    body: 'Will your money last until the end of the period? See your daily limit, this week and tips to stay on track.',
  },
  {
    targets: ['nav-/savings', 'nav-more', 'more-mobile'],
    title: 'Savings Vault',
    body: 'Create savings goals, move money into them and track progress. Close a goal to lock it; reopen it any time.',
  },
  {
    targets: ['nav-/analytics', 'nav-more', 'more-mobile'],
    title: 'Analytics',
    body: 'Charts of where your money goes: by category, by month and over time.',
  },
  {
    targets: ['nav-/budget', 'nav-more', 'more-mobile'],
    title: 'Budget',
    body: 'Set a spending limit for each category and see how much is left before you overspend.',
  },
  {
    targets: ['nav-/notes', 'nav-more', 'more-mobile'],
    title: 'Notes',
    body: 'Keep money reminders: who owes you, bills to pay, plans for the month.',
  },
  {
    targets: ['nav-/activity', 'nav-more', 'more-mobile'],
    title: 'Activity',
    body: 'A history of every transaction you edited or deleted, with the old and new values.',
  },
  {
    targets: ['whatif'],
    title: 'What-If mode',
    body: 'Try out a purchase without really saving it, to see how it would affect your balance and survival days. Turn it off to clear the simulation.',
  },
  {
    targets: ['sync'],
    title: 'Works offline',
    body: 'No network? Keep adding entries. They are saved on this device and sync automatically when you are back online. A badge appears in the header while anything is waiting.',
  },
  {
    targets: ['profile', 'more-mobile'],
    title: 'Profile & export',
    body: 'Export your data to Excel or CSV, or log out from here.',
  },
  {
    targets: ['tour'],
    title: 'Replay the tour',
    body: 'Forgot where something is? Tap this compass button any time to take the tour again.',
  },
  {
    title: "You're all set 🎉",
    body: 'Start by adding your first transaction. Tip: add Money Logger to your home screen so it opens like an app.',
  },
];

// ── tiny global store so any button can start the tour ───────────────────
let open = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const setOpen = (v: boolean) => {
  open = v;
  emit();
};
export const startTour = () => setOpen(true);
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const doneKey = (userId: number | string | undefined) => `ml-tour-done:${userId ?? 'anon'}`;

function findTarget(ids: string[] | undefined): HTMLElement | null {
  for (const id of ids ?? []) {
    const els = document.querySelectorAll<HTMLElement>(`[data-tour="${CSS.escape(id)}"]`);
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
    }
  }
  return null;
}

type Box = { top: number; left: number; width: number; height: number };
const PAD = 6;
const CARD_W = 320;

export function ProductTour() {
  const isOpen = useSyncExternalStore(subscribe, () => open);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);

  // First visit: show the tour once per account on this device.
  useEffect(() => {
    if (!user || location.pathname !== '/') return;
    if (localStorage.getItem(doneKey(user.id))) return;
    const t = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(t);
  }, [user, location.pathname]);

  // Every start begins on the dashboard at step 1.
  useEffect(() => {
    if (!isOpen) return;
    setIndex(0);
    if (location.pathname !== '/') navigate('/');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const step = STEPS[index];

  const measure = useCallback(() => {
    setVw(window.innerWidth);
    setVh(window.innerHeight);
    const el = findTarget(step?.targets);
    if (!el) return setBox(null);
    const r = el.getBoundingClientRect();
    setBox({ top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 });
  }, [step]);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const el = findTarget(step?.targets);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 90) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    measure();
    // Re-measure while smooth scrolling / animations settle.
    const timers = [120, 350, 700].map((ms) => setTimeout(measure, ms));
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [isOpen, index, measure, step]);

  const finish = useCallback(() => {
    if (user) localStorage.setItem(doneKey(user.id), new Date().toISOString());
    setOpen(false);
  }, [user]);

  const next = useCallback(() => (index >= STEPS.length - 1 ? finish() : setIndex((i) => i + 1)), [index, finish]);
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      else if (e.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, next, back, finish]);

  if (!isOpen || !step) return null;

  // Card position: below the target if there is room, otherwise above, otherwise pinned to the
  // bottom of the screen. Phones get a full-width card (12px margins); larger screens a 320px
  // card lined up with the target. With no target the card is centred by a flex wrapper
  // (not a CSS transform, which the slide-in animation would overwrite).
  const NEED = 220; // approx. card height + gap
  const mobile = vw < 640;
  const cardW = Math.min(CARD_W, vw - 24);
  let cardStyle: React.CSSProperties | null = null;
  if (box) {
    const horizontal: React.CSSProperties = mobile
      ? { left: 12, right: 12 }
      : { left: Math.min(Math.max(12, box.left + box.width / 2 - cardW / 2), vw - cardW - 12), width: cardW };
    const below = box.top + box.height + 12;
    if (vh - below > NEED) cardStyle = { ...horizontal, top: below };
    else if (box.top - 12 > NEED) cardStyle = { ...horizontal, bottom: vh - box.top + 12 };
    else cardStyle = { ...horizontal, bottom: 'calc(12px + env(safe-area-inset-bottom))' };
  }

  const last = index === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="App tour">
      {/* Dim layer + spotlight hole */}
      {box ? (
        <motion.div
          className="absolute rounded-2xl ring-2 ring-white/90 pointer-events-none"
          initial={false}
          animate={{ top: box.top, left: box.left, width: box.width, height: box.height }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          style={{ boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)' }}
        />
      ) : (
        <div className="absolute inset-0 bg-slate-900/60" />
      )}
      {/* Blocks clicks on the page underneath */}
      <div className="absolute inset-0" />

      <div className={cardStyle ? 'contents' : 'absolute inset-0 flex items-center justify-center p-3'}>
      <AnimatePresence mode="wait">
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className={`${cardStyle ? 'absolute' : 'relative w-full max-w-sm'} bg-white rounded-2xl shadow-2xl border border-gray-100 p-4`}
          style={cardStyle ?? undefined}
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white">
              <Compass className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-bold text-gray-900 leading-snug">{step.title}</h3>
              <p className="text-sm text-gray-600 mt-1">{step.body}</p>
            </div>
            <button onClick={finish} className="w-7 h-7 shrink-0 rounded-lg hover:bg-gray-100 flex items-center justify-center" aria-label="Close tour">
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>

          <div className="flex items-center gap-1 mt-4 mb-3" aria-hidden>
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-gradient-to-r from-blue-600 to-purple-600' : i < index ? 'w-1.5 bg-purple-300' : 'w-1.5 bg-gray-200'}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {index === 0 ? (
              <button onClick={finish} className="text-sm text-gray-500 hover:text-gray-800 px-2 py-1.5">
                Skip tour
              </button>
            ) : (
              <button onClick={back} className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 px-2 py-1.5">
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            )}
            <span className="ml-auto text-xs text-gray-400 tabular-nums">
              {index + 1} / {STEPS.length}
            </span>
            <button
              onClick={next}
              autoFocus
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow"
            >
              {last ? (
                <>
                  Get started <Check className="w-4 h-4" />
                </>
              ) : (
                <>
                  {index === 0 ? "Let's go" : 'Next'} <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
      </div>
    </div>
  );
}
