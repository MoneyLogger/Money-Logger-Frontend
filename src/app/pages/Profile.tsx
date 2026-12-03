import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  User as UserIcon, Mail, Phone, KeyRound, Eye, EyeOff, Loader2, BadgeCheck, AlertCircle, Shield, CalendarDays, Bell, LogOut,
  Receipt, ArrowUpCircle, ArrowDownCircle, Tag, Check, X, Pencil,
} from 'lucide-react';
import { motion } from 'motion/react';
import { api, ApiError, errorMessage, ProfileStats } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../lib/money';
import { EmailUpdatesToggle } from '../components/EmailUpdatesToggle';

const card = 'rounded-2xl bg-white/85 backdrop-blur-sm border border-white/60 shadow-lg p-4 sm:p-6';
const input =
  'w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-300 disabled:bg-gray-50 disabled:text-gray-500';
const label = 'block text-sm font-medium text-gray-700 mb-1.5';
const primary =
  'inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow disabled:opacity-50';
const secondary =
  'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:border-purple-300 hover:text-purple-700 disabled:opacity-50';

/** DRF field errors → { field: "first message" } */
function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError) || !err.data || typeof err.data !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(err.data as Record<string, unknown>)) {
    if (k === 'error' || k === 'code') continue;
    out[k] = Array.isArray(v) ? String(v[0]) : String(v);
  }
  return out;
}

function SectionTitle({ icon: Icon, title, subtitle }: { icon: typeof UserIcon; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="p-2 rounded-xl bg-gradient-to-br from-blue-100 to-purple-100 text-purple-700 shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        {subtitle && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

export function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    api
      .getProfile()
      .then(({ user: fresh, stats: s }) => {
        updateUser(fresh);
        setStats(s);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [updateUser]);

  if (!user) return null;
  const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
  const display = fullName || user.username;

  return (
    <div className="max-w-5xl mx-auto space-y-5 md:space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white shadow-xl">
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-[-5rem] w-40 h-40 rounded-full bg-white/10" />
        <div className="relative p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-3xl sm:text-4xl font-bold shrink-0 ring-2 ring-white/30">
            {display[0]?.toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl font-bold truncate">{display}</h1>
            <p className="text-white/80 text-sm truncate">@{user.username}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-medium max-w-full">
                <Mail className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{user.email}</span>
                {user.is_email_verified && <BadgeCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
              </span>
              {user.date_joined && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-xs font-medium">
                  <CalendarDays className="w-3.5 h-3.5" /> Member since {format(new Date(user.date_joined), 'MMM yyyy')}
                </span>
              )}
              {user.is_admin && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-300/25 text-xs font-semibold">
                  <Shield className="w-3.5 h-3.5" /> Admin
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      {stats?.has_data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Stat icon={Receipt} label="Transactions" value={stats.tx_count.toLocaleString('en-IN')} tint="text-blue-600 bg-blue-50" />
          <Stat icon={ArrowUpCircle} label="Total income" value={formatINR(stats.total_income)} tint="text-green-600 bg-green-50" />
          <Stat icon={ArrowDownCircle} label="Total expense" value={formatINR(stats.total_expense)} tint="text-red-600 bg-red-50" />
          <Stat icon={Tag} label="Top category" value={stats.top_category ?? 'None'} hint={stats.top_category ? formatINR(stats.top_category_amount) : undefined} tint="text-purple-600 bg-purple-50" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 md:gap-6 items-start">
        <div className="space-y-5 md:space-y-6">
          <DetailsCard loaded={loaded} />
          <EmailCard />
        </div>
        <div className="space-y-5 md:space-y-6">
          <PasswordCard />
          <div className={card}>
            <SectionTitle icon={Bell} title="Notifications" subtitle="Email updates are on for everyone by default. Turn them off any time." />
            <EmailUpdatesToggle className="px-3 py-3 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-800" />
            <p className="text-xs text-gray-500 mt-2">Important account emails (sign-in codes, security notices) are always sent.</p>
          </div>
          <button
            onClick={async () => {
              await logout();
              navigate('/login', { replace: true });
            }}
            className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl border border-red-200 bg-white/80 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            <LogOut className="w-4 h-4" /> Log out
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label: l, value, hint, tint }: { icon: typeof UserIcon; label: string; value: string; hint?: string; tint: string }) {
  return (
    <div className="rounded-2xl bg-white/85 border border-white/60 shadow p-3.5 sm:p-4 min-w-0">
      <div className={`inline-flex p-2 rounded-xl ${tint} mb-2`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-xs text-gray-500">{l}</p>
      <p className="text-base sm:text-xl font-bold text-gray-900 truncate" title={value}>
        {value}
      </p>
      {hint && <p className="text-xs text-gray-500 truncate">{hint}</p>}
    </div>
  );
}

/* ── Personal details ─────────────────────────────────────────────── */
function DetailsCard({ loaded }: { loaded: boolean }) {
  const { user, updateUser } = useAuth();
  const initial = useMemo(
    () => ({ first_name: user?.first_name ?? '', last_name: user?.last_name ?? '', mobile_number: user?.mobile_number ?? '' }),
    [user?.first_name, user?.last_name, user?.mobile_number],
  );
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Fill the form once the fresh profile arrives.
  useEffect(() => setForm(initial), [initial]);

  const dirty = form.first_name.trim() !== initial.first_name || form.last_name.trim() !== initial.last_name || form.mobile_number.trim() !== initial.mobile_number;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSaving(true);
    try {
      const res = await api.updateProfile({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        mobile_number: form.mobile_number.trim(),
      });
      if (res.user) updateUser(res.user);
      toast.success('Profile updated');
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(fe);
      if (!Object.keys(fe).length) toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={save} className={card}>
      <SectionTitle icon={UserIcon} title="Personal details" subtitle="Your name is used to greet you in the app and in emails." />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={label} htmlFor="pf-first">
            First name
          </label>
          <input id="pf-first" className={input} value={form.first_name} onChange={set('first_name')} maxLength={150} autoComplete="given-name" disabled={!loaded} />
          {errors.first_name && <p className="text-xs text-red-600 mt-1">{errors.first_name}</p>}
        </div>
        <div>
          <label className={label} htmlFor="pf-last">
            Last name
          </label>
          <input id="pf-last" className={input} value={form.last_name} onChange={set('last_name')} maxLength={150} autoComplete="family-name" disabled={!loaded} />
          {errors.last_name && <p className="text-xs text-red-600 mt-1">{errors.last_name}</p>}
        </div>
        <div>
          <label className={label} htmlFor="pf-user">
            Username
          </label>
          <input id="pf-user" className={input} value={user?.username ?? ''} disabled />
          <p className="text-[11px] text-gray-400 mt-1">Usernames can't be changed.</p>
        </div>
        <div>
          <label className={label} htmlFor="pf-mobile">
            Mobile number <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="pf-mobile"
              className={`${input} pl-9`}
              value={form.mobile_number}
              onChange={set('mobile_number')}
              inputMode="tel"
              autoComplete="tel"
              placeholder="+91 98765 43210"
              maxLength={20}
              disabled={!loaded}
            />
          </div>
          {errors.mobile_number && <p className="text-xs text-red-600 mt-1">{errors.mobile_number}</p>}
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-5">
        {dirty && (
          <button type="button" onClick={() => setForm(initial)} className={secondary} disabled={saving}>
            Cancel
          </button>
        )}
        <button type="submit" className={primary} disabled={!dirty || saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Save changes
        </button>
      </div>
    </form>
  );
}

/* ── Email (change with a code sent to the new address) ───────────── */
function EmailCard() {
  const { user, updateUser } = useAuth();
  const [step, setStep] = useState<'view' | 'edit' | 'code'>('view');
  const [email, setEmail] = useState('');
  const [target, setTarget] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reset = () => {
    setStep('view');
    setEmail('');
    setCode('');
    setError('');
  };

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = email.trim().toLowerCase();
    if (next === (user?.email ?? '').toLowerCase()) {
      setError('That is already your email address.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await api.updateProfile({ email: next });
      setTarget(res.email_change_target || next);
      setStep('code');
      toast.success(`We sent a 6-digit code to ${res.email_change_target || next}`);
    } catch (err) {
      setError(fieldErrors(err).email || errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.verifyNewEmail(code.trim(), target);
      updateUser(res.user);
      toast.success('Email updated');
      reset();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={card}>
      <SectionTitle icon={Mail} title="Email address" subtitle="Used to sign in, reset your password and receive account emails." />
      {step === 'view' && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 min-w-0 flex items-center gap-2 px-3.5 h-11 rounded-xl bg-gray-50 border border-gray-200">
            <span className="text-sm text-gray-900 truncate">{user?.email}</span>
            {user?.is_email_verified ? (
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 shrink-0">
                <BadgeCheck className="w-3.5 h-3.5" /> Verified
              </span>
            ) : (
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 shrink-0">
                <AlertCircle className="w-3.5 h-3.5" /> Not verified
              </span>
            )}
          </div>
          <button onClick={() => setStep('edit')} className={secondary}>
            <Pencil className="w-4 h-4" /> Change
          </button>
        </div>
      )}

      {step === 'edit' && (
        <form onSubmit={sendCode}>
          <label className={label} htmlFor="pf-email">
            New email address
          </label>
          <input id="pf-email" type="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus autoComplete="email" />
          <p className="text-xs text-gray-500 mt-1.5">We'll send a code to the new address. Your email only changes after you enter it.</p>
          {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
          <div className="flex justify-end gap-2 mt-4">
            <button type="button" onClick={reset} className={secondary} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className={primary} disabled={busy || !email.trim()}>
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Send code
            </button>
          </div>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={verify}>
          <p className="text-sm text-gray-600 mb-3">
            Enter the 6-digit code we sent to <strong className="text-gray-900 break-all">{target}</strong>.
          </p>
          <input
            className={`${input} text-center text-lg tracking-[0.5em] font-semibold`}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="••••••"
            autoFocus
            required
          />
          {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
          <div className="flex flex-wrap justify-between gap-2 mt-4">
            <button type="button" onClick={() => setStep('edit')} className="text-sm text-gray-500 hover:text-purple-700" disabled={busy}>
              Use a different email
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={reset} className={secondary} disabled={busy}>
                <X className="w-4 h-4" /> Cancel
              </button>
              <button type="submit" className={primary} disabled={busy || code.length !== 6}>
                {busy && <Loader2 className="w-4 h-4 animate-spin" />} Verify
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

/* ── Password ─────────────────────────────────────────────────────── */
function strength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (!pw) return { score: 0, label: '', cls: '' };
  if (score <= 2) return { score: 1, label: 'Weak', cls: 'bg-red-500' };
  if (score === 3) return { score: 2, label: 'Fair', cls: 'bg-amber-500' };
  if (score === 4) return { score: 3, label: 'Good', cls: 'bg-blue-500' };
  return { score: 4, label: 'Strong', cls: 'bg-emerald-500' };
}

function PasswordField({ id, value, onChange, autoComplete, error }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; error?: string }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} className={`${input} pr-11`} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-purple-600"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
    </>
  );
}

function PasswordCard() {
  const { user, updateUser } = useAuth();
  const hasPassword = user?.has_password !== false;
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const s = strength(next);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) {
      setErrors({ confirm_password: 'Passwords do not match.' });
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      const res = await api.changePassword({ ...(hasPassword ? { old_password: current } : {}), new_password: next, confirm_password: confirm });
      toast.success(res.message);
      setCurrent('');
      setNext('');
      setConfirm('');
      if (!hasPassword) updateUser({ has_password: true });
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(fe);
      if (!Object.keys(fe).length) toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={card}>
      <SectionTitle
        icon={KeyRound}
        title={hasPassword ? 'Change password' : 'Set a password'}
        subtitle={hasPassword ? 'Use at least 8 characters that are hard to guess.' : 'You sign in with Google. Add a password to also sign in with your email.'}
      />
      <div className="space-y-4">
        {hasPassword && (
          <div>
            <label className={label} htmlFor="pw-current">
              Current password
            </label>
            <PasswordField id="pw-current" value={current} onChange={setCurrent} autoComplete="current-password" error={errors.old_password} />
          </div>
        )}
        <div>
          <label className={label} htmlFor="pw-new">
            New password
          </label>
          <PasswordField id="pw-new" value={next} onChange={setNext} autoComplete="new-password" error={errors.new_password} />
          {next && (
            <div className="flex items-center gap-2 mt-2">
              <div className="flex-1 grid grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((i) => (
                  <span key={i} className={`h-1.5 rounded-full ${i <= s.score ? s.cls : 'bg-gray-200'}`} />
                ))}
              </div>
              <span className="text-[11px] font-semibold text-gray-500 w-12 text-right">{s.label}</span>
            </div>
          )}
        </div>
        <div>
          <label className={label} htmlFor="pw-confirm">
            Confirm new password
          </label>
          <PasswordField id="pw-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" error={errors.confirm_password} />
        </div>
      </div>
      <div className="flex justify-end mt-5">
        <button type="submit" className={primary} disabled={saving || !next || !confirm || (hasPassword && !current)}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} {hasPassword ? 'Update password' : 'Set password'}
        </button>
      </div>
    </form>
  );
}
