import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import {
  ArrowLeft, Send, FlaskConical, Monitor, Smartphone, Loader2, Megaphone, ShieldAlert, Search, X, Users, Sparkles,
  Bold, Link2, List, UserRound, MousePointerClick,
} from 'lucide-react';
import { api, errorMessage, EmailAudience, EmailDraft, EmailKind, AdminUserRow } from '../../lib/api';
import { AdminCard } from '../../components/admin/AdminUI';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '../../components/ui/alert-dialog';

const AUDIENCES: { id: EmailAudience; label: string; hint: string }[] = [
  { id: 'all', label: 'All users', hint: 'Every active account' },
  { id: 'new_7d', label: 'New this week', hint: 'Joined in the last 7 days' },
  { id: 'active_7d', label: 'Active users', hint: 'Used the app in the last 7 days' },
  { id: 'inactive_14d', label: 'Inactive users', hint: 'Not seen for 14+ days' },
  { id: 'admins', label: 'Admins', hint: 'Admin accounts only' },
  { id: 'selected', label: 'Pick users', hint: 'Choose people one by one' },
];

const APP_URL = typeof window !== 'undefined' ? window.location.origin : '';

const TEMPLATES: { label: string; emoji: string; draft: Partial<EmailDraft> }[] = [
  {
    label: 'New feature',
    emoji: '🎉',
    draft: {
      kind: 'announcement',
      audience: 'all',
      subject: "New in Money Logger: you'll love this, {first_name}",
      body: `Hi {first_name},

We just added something new to **Money Logger**:

- **Feature name**: what it does in one line.
- **Why it helps**: how it saves time or money.

Open the app to try it. As always, reply to this email if you have ideas or questions.

Thanks for using Money Logger!`,
      button_text: 'Try it now',
      button_url: APP_URL,
    },
  },
  {
    label: 'We miss you',
    emoji: '👋',
    draft: {
      kind: 'announcement',
      audience: 'inactive_14d',
      subject: '{first_name}, your money misses you 👋',
      body: `Hi {first_name},

It's been a while since you last logged an expense. Even 30 seconds a day keeps your budget honest.

Here's a quick restart:
- Add today's spending
- Check how many days your money will last on the **Survival** page

See you there!`,
      button_text: 'Open Money Logger',
      button_url: APP_URL,
    },
  },
  {
    label: 'Maintenance',
    emoji: '🛠️',
    draft: {
      kind: 'notice',
      audience: 'all',
      subject: 'Scheduled maintenance on [date]',
      body: `Hi {first_name},

Money Logger will be briefly unavailable on **[date] from [time] to [time] IST** while we upgrade our servers.

Your data is safe. Anything you add on your phone while offline will sync automatically once we're back.

Sorry for the inconvenience, and thanks for your patience.`,
      button_text: '',
      button_url: '',
    },
  },
  {
    label: 'Monthly tip',
    emoji: '💡',
    draft: {
      kind: 'announcement',
      audience: 'active_7d',
      subject: 'Money tip of the month',
      body: `Hi {first_name},

**Tip:** set a budget for your top 3 spending categories. People who do usually spend noticeably less in those categories within a month.

Open **Budget** in the app to set yours in under a minute.`,
      button_text: 'Set my budget',
      button_url: `${APP_URL}/budget`,
    },
  },
];

const empty: EmailDraft = { subject: '', body: '', kind: 'announcement', audience: 'all', user_ids: [], button_text: '', button_url: '' };

type Picked = { id: number; name: string; email: string };

export function AdminEmailCompose() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  // Opened from Users › ⋯ › Send email: start with that person picked.
  const [picked, setPicked] = useState<Picked[]>(() => {
    const id = Number(params.get('to'));
    return id ? [{ id, name: params.get('name') || `User #${id}`, email: params.get('email') || '' }] : [];
  });
  const [draft, setDraft] = useState<EmailDraft>(() => (picked.length ? { ...empty, audience: 'selected' } : empty));
  const [showButton, setShowButton] = useState(false);

  const [preview, setPreview] = useState<{ html: string; recipients: number; unsubscribed: number } | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [device, setDevice] = useState<'phone' | 'desktop'>('desktop');
  const [testing, setTesting] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [sending, setSending] = useState(false);

  const set = <K extends keyof EmailDraft>(key: K, value: EmailDraft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const payload: EmailDraft = useMemo(
    () => ({
      ...draft,
      subject: draft.subject.trim(),
      user_ids: draft.audience === 'selected' ? picked.map((p) => p.id) : [],
      button_text: showButton ? draft.button_text?.trim() : '',
      button_url: showButton ? draft.button_url?.trim() : '',
    }),
    [draft, picked, showButton],
  );

  const ready = payload.subject.length > 0 && payload.body.trim().length > 0 && (payload.audience !== 'selected' || picked.length > 0);

  // Live preview + recipient count (debounced).
  useEffect(() => {
    if (!ready) {
      setPreview(null);
      setPreviewError(null);
      return;
    }
    let cancelled = false;
    setPreviewing(true);
    const t = setTimeout(async () => {
      try {
        const res = await api.previewAdminEmail(payload);
        if (!cancelled) {
          setPreview(res);
          setPreviewError(null);
        }
      } catch (err) {
        if (!cancelled) setPreviewError(errorMessage(err));
      } finally {
        if (!cancelled) setPreviewing(false);
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [payload, ready]);

  const applyTemplate = (t: (typeof TEMPLATES)[number]) => {
    setDraft((d) => ({ ...d, ...t.draft, user_ids: d.user_ids }));
    setShowButton(!!t.draft.button_text);
  };

  /** Wrap the selection (or insert) in the body textarea. */
  const insert = (before: string, after = '', placeholder = '') => {
    const el = bodyRef.current;
    const value = draft.body;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || placeholder;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    set('body', next);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = start + before.length;
      el?.setSelectionRange(pos, pos + selected.length);
    });
  };

  const sendTest = async () => {
    setTesting(true);
    try {
      const res = await api.testAdminEmail(payload);
      toast.success(res.message);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setTesting(false);
    }
  };

  const send = async () => {
    setSending(true);
    try {
      const c = await api.createAdminEmail(payload);
      setConfirm(false);
      navigate(`/admin/emails/${c.id}?send=1`, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
      setSending(false);
    }
  };

  const recipients = preview?.recipients ?? 0;

  return (
    <div>
      <Link to="/admin/emails" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-3">
        <ArrowLeft className="w-4 h-4" /> Emails
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">New email</h2>
          <p className="text-sm text-gray-500 mt-1">Each person gets their own copy. Nobody sees other users' addresses.</p>
        </div>
      </div>

      {/* Templates */}
      <div className="flex gap-2 overflow-x-auto pb-1 mb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 shrink-0 pr-1">
          <Sparkles className="w-3.5 h-3.5" /> Start from
        </span>
        {TEMPLATES.map((t) => (
          <button
            key={t.label}
            onClick={() => applyTemplate(t)}
            className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white border border-gray-200 text-sm text-gray-700 hover:border-purple-300 hover:text-purple-700"
          >
            <span>{t.emoji}</span> {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-4 lg:gap-6 items-start">
        {/* ── Form ── */}
        <div className="space-y-4">
          <AdminCard className="p-4 sm:p-5">
            <p className="text-sm font-semibold text-gray-900 mb-2.5">Who gets it?</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AUDIENCES.map((a) => {
                const on = draft.audience === a.id;
                return (
                  <button
                    key={a.id}
                    onClick={() => set('audience', a.id)}
                    className={`text-left px-3 py-2.5 rounded-xl border transition-colors ${
                      on ? 'border-purple-400 bg-purple-50/70 ring-1 ring-purple-300' : 'border-gray-200 bg-white hover:border-purple-200'
                    }`}
                  >
                    <p className={`text-sm font-semibold ${on ? 'text-purple-800' : 'text-gray-800'}`}>{a.label}</p>
                    <p className="text-[11px] text-gray-500 leading-snug mt-0.5">{a.hint}</p>
                  </button>
                );
              })}
            </div>
            {draft.audience === 'selected' && <UserPicker picked={picked} setPicked={setPicked} />}

            <p className="text-sm font-semibold text-gray-900 mt-5 mb-2.5">Type</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  { id: 'announcement', icon: Megaphone, label: 'Announcement', hint: 'News, tips, features. Skips people who unsubscribed.' },
                  { id: 'notice', icon: ShieldAlert, label: 'Important account notice', hint: 'Security or maintenance only. Reaches everyone.' },
                ] as { id: EmailKind; icon: typeof Megaphone; label: string; hint: string }[]
              ).map((k) => {
                const on = draft.kind === k.id;
                const Icon = k.icon;
                return (
                  <button
                    key={k.id}
                    onClick={() => set('kind', k.id)}
                    className={`flex items-start gap-2.5 text-left px-3 py-2.5 rounded-xl border transition-colors ${
                      on ? 'border-purple-400 bg-purple-50/70 ring-1 ring-purple-300' : 'border-gray-200 bg-white hover:border-purple-200'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${on ? 'text-purple-700' : 'text-gray-400'}`} />
                    <span>
                      <span className={`block text-sm font-semibold ${on ? 'text-purple-800' : 'text-gray-800'}`}>{k.label}</span>
                      <span className="block text-[11px] text-gray-500 leading-snug mt-0.5">{k.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </AdminCard>

          <AdminCard className="p-4 sm:p-5">
            <label className="block text-sm font-semibold text-gray-900 mb-1.5" htmlFor="em-subject">
              Subject
            </label>
            <input
              id="em-subject"
              value={draft.subject}
              onChange={(e) => set('subject', e.target.value)}
              maxLength={150}
              placeholder="e.g. New: close and reopen your savings goals"
              className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 mt-4 mb-1.5">
              <label className="text-sm font-semibold text-gray-900" htmlFor="em-body">
                Message
              </label>
              <div className="flex items-center gap-1">
                <ToolButton title="Bold" onClick={() => insert('**', '**', 'bold text')}>
                  <Bold className="w-3.5 h-3.5" />
                </ToolButton>
                <ToolButton title="Link" onClick={() => insert('[', '](https://)', 'link text')}>
                  <Link2 className="w-3.5 h-3.5" />
                </ToolButton>
                <ToolButton title="Bullet" onClick={() => insert('\n- ', '', 'point')}>
                  <List className="w-3.5 h-3.5" />
                </ToolButton>
                <ToolButton title="Insert first name" onClick={() => insert('{first_name}')}>
                  <UserRound className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-semibold">Name</span>
                </ToolButton>
              </div>
            </div>
            <textarea
              id="em-body"
              ref={bodyRef}
              value={draft.body}
              onChange={(e) => set('body', e.target.value)}
              rows={11}
              maxLength={20000}
              placeholder={'Hi {first_name},\n\nWrite your message here…'}
              className="w-full px-3.5 py-3 rounded-xl border border-gray-200 bg-white text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-purple-300 resize-y"
            />
            <p className="text-[11px] text-gray-500 mt-1.5 leading-relaxed">
              Blank line = new paragraph · <code className="text-purple-700">**bold**</code> ·{' '}
              <code className="text-purple-700">[text](https://link)</code> · <code className="text-purple-700">- bullet</code> ·{' '}
              <code className="text-purple-700">{'{first_name}'}</code> <code className="text-purple-700">{'{name}'}</code>{' '}
              <code className="text-purple-700">{'{username}'}</code> are filled in for each person.
            </p>

            <label className="flex items-center gap-2 mt-4 text-sm font-medium text-gray-800 cursor-pointer select-none">
              <input type="checkbox" checked={showButton} onChange={(e) => setShowButton(e.target.checked)} className="w-4 h-4 accent-purple-600" />
              <MousePointerClick className="w-4 h-4 text-gray-400" /> Add a button
            </label>
            {showButton && (
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2 mt-2">
                <input
                  value={draft.button_text}
                  onChange={(e) => set('button_text', e.target.value)}
                  maxLength={40}
                  placeholder="Button text"
                  className="h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
                <input
                  value={draft.button_url}
                  onChange={(e) => set('button_url', e.target.value)}
                  placeholder={`${APP_URL}/`}
                  inputMode="url"
                  className="h-10 px-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
              </div>
            )}
          </AdminCard>
        </div>

        {/* ── Preview + send ── */}
        <div className="space-y-4 xl:sticky xl:top-20">
          <AdminCard className="overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-100">
              <p className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                Preview {previewing && <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-500" />}
              </p>
              <div className="flex p-0.5 rounded-lg bg-gray-100">
                {(['desktop', 'phone'] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setDevice(d)}
                    className={`inline-flex items-center gap-1 px-2.5 h-7 rounded-md text-xs font-medium ${
                      device === d ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'
                    }`}
                  >
                    {d === 'desktop' ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5" />}
                    <span className="capitalize">{d}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-slate-100 p-3 sm:p-4 flex justify-center">
              {preview ? (
                <iframe
                  title="Email preview"
                  srcDoc={preview.html}
                  sandbox=""
                  className={`bg-white rounded-xl border border-gray-200 shadow-sm transition-all ${device === 'phone' ? 'w-[375px] max-w-full h-[560px]' : 'w-full h-[560px]'}`}
                />
              ) : (
                <div className="h-[260px] w-full flex flex-col items-center justify-center text-center text-sm text-gray-500 px-6">
                  {previewError ? (
                    <span className="text-red-600">{previewError}</span>
                  ) : (
                    <>Add a subject and message to see how the email will look. Your own name is used in the preview.</>
                  )}
                </div>
              )}
            </div>
          </AdminCard>

          <AdminCard className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900">
                  {ready && preview ? `Will send to ${recipients} ${recipients === 1 ? 'person' : 'people'}` : 'Recipients'}
                </p>
                <p className="text-xs text-gray-500">
                  {ready && preview
                    ? preview.unsubscribed
                      ? `${preview.unsubscribed} unsubscribed ${preview.unsubscribed === 1 ? 'user is' : 'users are'} skipped.`
                      : draft.kind === 'notice'
                        ? 'Account notices reach everyone, including unsubscribed users.'
                        : 'Nobody in this group has unsubscribed.'
                    : 'Fill in the email to see the count.'}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 mt-4">
              <button
                onClick={sendTest}
                disabled={!ready || testing}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:border-purple-300 hover:text-purple-700 disabled:opacity-50"
              >
                {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FlaskConical className="w-4 h-4" />} Send test to me
              </button>
              <button
                onClick={() => setConfirm(true)}
                disabled={!ready || !preview || recipients === 0 || previewing}
                className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow disabled:opacity-50"
              >
                <Send className="w-4 h-4" /> {preview && recipients ? `Send to ${recipients}` : 'Send'}
              </button>
            </div>
          </AdminCard>
        </div>
      </div>

      <AlertDialog open={confirm} onOpenChange={(o) => !sending && setConfirm(o)}>
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>
              Send “{payload.subject}” to {recipients} {recipients === 1 ? 'person' : 'people'}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Emails can't be unsent. Keep the next page open while it sends; you can resume later if you close it.
              {draft.kind === 'notice' && ' This is an account notice, so it also reaches people who unsubscribed.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                send();
              }}
              disabled={sending}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {sending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />} Send now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ToolButton({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="inline-flex items-center gap-1 h-7 px-2 rounded-lg border border-gray-200 bg-white text-gray-600 hover:border-purple-300 hover:text-purple-700"
    >
      {children}
    </button>
  );
}

function UserPicker({ picked, setPicked }: { picked: Picked[]; setPicked: (fn: (p: Picked[]) => Picked[]) => void }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await api.getAdminUsers({ search: q, page_size: 8 });
        if (!cancelled) setResults(res.results);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query]);

  const add = (u: AdminUserRow) => {
    setPicked((p) => (p.some((x) => x.id === u.id) ? p : [...p, { id: u.id, name: u.name || u.username, email: u.email }]));
    setQuery('');
  };

  return (
    <div className="mt-3">
      {picked.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {picked.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1 pl-2.5 pr-1 h-7 rounded-full bg-purple-100 text-purple-800 text-xs font-medium">
              {p.name}
              <button onClick={() => setPicked((all) => all.filter((x) => x.id !== p.id))} className="w-5 h-5 rounded-full hover:bg-purple-200 flex items-center justify-center" aria-label={`Remove ${p.name}`}>
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="relative">
        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, username or email"
          className="w-full h-10 pl-9 pr-9 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
        />
        {loading && <Loader2 className="w-4 h-4 animate-spin text-purple-500 absolute right-3 top-1/2 -translate-y-1/2" />}
      </div>
      {query.trim() && !loading && (
        <div className="mt-1.5 rounded-xl border border-gray-200 bg-white divide-y divide-gray-100 max-h-60 overflow-y-auto">
          {results.length === 0 ? (
            <p className="px-3 py-2.5 text-sm text-gray-500">No users match “{query.trim()}”.</p>
          ) : (
            results.map((u) => {
              const already = picked.some((p) => p.id === u.id);
              return (
                <button
                  key={u.id}
                  disabled={already || !u.email}
                  onClick={() => add(u)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 text-left hover:bg-purple-50/60 disabled:opacity-50"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-gray-900 truncate">{u.name || u.username}</span>
                    <span className="block text-xs text-gray-500 truncate">{u.email || 'No email address'}</span>
                  </span>
                  <span className="text-xs text-purple-700 font-semibold shrink-0">{already ? 'Added' : 'Add'}</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
