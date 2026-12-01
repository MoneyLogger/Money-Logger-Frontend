import { FormEvent, ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ArrowLeft, Eye, EyeOff, KeyRound, Copy, Check, ShieldCheck, User as UserIcon, MailCheck, Loader2, UserPlus, Wand2 } from 'lucide-react';
import { api, ApiError, AdminUserRow, errorMessage } from '../../lib/api';
import { AdminCard, CardHeader, PageIntro, Avatar } from '../../components/admin/AdminUI';

type Field = 'username' | 'email' | 'first_name' | 'last_name' | 'password';
type Errors = Partial<Record<Field | 'error', string>>;

const input =
  'w-full h-11 px-3.5 rounded-xl border bg-white text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-400';
const label = 'block text-sm font-medium text-gray-700 mb-1.5';

/** 14-character password with upper, lower, digits and a symbol (crypto-random). */
function generatePassword() {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789', '!@#$%&*?'];
  const all = sets.join('');
  const rand = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const chars = sets.map((s) => s[rand(s.length)]);
  while (chars.length < 14) chars.push(all[rand(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1.5 text-xs text-red-600">{msg}</p> : null;
}

function Choice({ active, onClick, icon, title, text }: { active: boolean; onClick: () => void; icon: ReactNode; title: string; text: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left flex items-start gap-3 p-3.5 rounded-xl border-2 transition-colors ${
        active ? 'border-purple-500 bg-purple-50/70' : 'border-gray-200 bg-white hover:border-purple-200'
      }`}
    >
      <span className={`p-2 rounded-lg shrink-0 ${active ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-500'}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-gray-900">{title}</span>
        <span className="block text-xs text-gray-500 mt-0.5">{text}</span>
      </span>
    </button>
  );
}

export function AdminCreateUser() {
  const navigate = useNavigate();
  const [form, setForm] = useState<Record<Field, string>>({ username: '', email: '', first_name: '', last_name: '', password: '' });
  const [isAdmin, setIsAdmin] = useState(false);
  const [requireVerification, setRequireVerification] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{ user: AdminUserRow; message: string; password: string; verify: boolean } | null>(null);
  const [copied, setCopied] = useState(false);

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const generate = () => {
    setForm((f) => ({ ...f, password: generatePassword() }));
    setShowPassword(true);
    setErrors((x) => ({ ...x, password: undefined }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const local: Errors = {};
    if (!form.username.trim()) local.username = 'Username is required.';
    else if (/\s/.test(form.username.trim())) local.username = 'No spaces. Letters, digits and @ . + - _ only.';
    if (!form.email.trim()) local.email = 'Email is required.';
    if (form.password.length < 8) local.password = 'At least 8 characters.';
    if (Object.keys(local).length) return setErrors(local);

    setSaving(true);
    setErrors({});
    try {
      const res = await api.createAdminUser({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        first_name: form.first_name.trim() || undefined,
        last_name: form.last_name.trim() || undefined,
        is_admin: isAdmin,
        require_verification: requireVerification,
      });
      toast.success(res.message);
      setCreated({ user: res.user, message: res.message, password: form.password, verify: requireVerification });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.data && typeof err.data === 'object' && !err.data.error) {
        const fieldErrors: Errors = {};
        for (const [k, v] of Object.entries(err.data)) fieldErrors[k as Field] = Array.isArray(v) ? v.join(' ') : String(v);
        setErrors(fieldErrors);
      } else {
        setErrors({ error: errorMessage(err) });
      }
    } finally {
      setSaving(false);
    }
  };

  const copyDetails = async () => {
    if (!created) return;
    const text = `Money Logger sign-in\nUsername: ${created.user.username}\nEmail: ${created.user.email}\nPassword: ${created.password}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy. Select the details and copy them manually.");
    }
  };

  const reset = () => {
    setForm({ username: '', email: '', first_name: '', last_name: '', password: '' });
    setIsAdmin(false);
    setRequireVerification(false);
    setShowPassword(false);
    setCreated(null);
  };

  const back = (
    <Link to="/admin/users" className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50">
      <ArrowLeft className="w-4 h-4" /> Users
    </Link>
  );

  if (created) {
    const u = created.user;
    return (
      <div className="max-w-xl">
        <PageIntro title="User created" subtitle={created.message}>{back}</PageIntro>
        <AdminCard className="p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <Avatar name={u.name} />
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 truncate flex items-center gap-1.5">
                {u.name}
                {u.is_admin && <ShieldCheck className="w-4 h-4 text-purple-600" aria-label="Admin" />}
              </p>
              <p className="text-sm text-gray-500 truncate">@{u.username} · {u.email}</p>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-gray-50 border border-gray-200 divide-y divide-gray-200 text-sm">
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-gray-500">Sign in with</span>
              <span className="font-medium text-gray-900 truncate">{u.email} or {u.username}</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-gray-500">Password</span>
              <span className="font-mono font-medium text-gray-900 break-all text-right">{created.password}</span>
            </div>
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-gray-500">Access</span>
              <span className="font-medium text-gray-900">{u.is_admin ? 'Admin (superuser)' : 'Regular user'}</span>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-500">
            {created.verify
              ? 'At their first sign-in they get a 6-digit code by email to confirm the address.'
              : 'They can sign in right away.'}{' '}
            The password is shown only now. Share it privately, and ask them to change it from their profile.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <button type="button" onClick={copyDetails} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold">
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy sign-in details'}
            </button>
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50">
              <UserPlus className="w-4 h-4" /> Create another
            </button>
            <button type="button" onClick={() => navigate('/admin/users')} className="h-10 px-4 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100">
              Done
            </button>
          </div>
        </AdminCard>
      </div>
    );
  }

  return (
    <div>
      <PageIntro title="Create user" subtitle="Add an account without the sign-up email step.">{back}</PageIntro>

      <form onSubmit={submit} className="grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-4 sm:gap-5 items-start">
        <div className="space-y-4 sm:space-y-5 min-w-0">
          {errors.error && <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{errors.error}</div>}

          <AdminCard>
            <CardHeader title="Account" subtitle="They sign in with the email or the username." />
            <div className="p-4 sm:p-6 grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cu-username" className={label}>Username</label>
                <input id="cu-username" className={`${input} ${errors.username ? 'border-red-300' : 'border-gray-200'}`} value={form.username} onChange={set('username')} placeholder="e.g. priya_s" autoComplete="off" autoFocus />
                <FieldError msg={errors.username} />
              </div>
              <div>
                <label htmlFor="cu-email" className={label}>Email</label>
                <input id="cu-email" type="email" className={`${input} ${errors.email ? 'border-red-300' : 'border-gray-200'}`} value={form.email} onChange={set('email')} placeholder="name@example.com" autoComplete="off" />
                <FieldError msg={errors.email} />
              </div>
              <div>
                <label htmlFor="cu-first" className={label}>First name <span className="text-gray-400 font-normal">(optional)</span></label>
                <input id="cu-first" className={`${input} border-gray-200`} value={form.first_name} onChange={set('first_name')} autoComplete="off" />
                <FieldError msg={errors.first_name} />
              </div>
              <div>
                <label htmlFor="cu-last" className={label}>Last name <span className="text-gray-400 font-normal">(optional)</span></label>
                <input id="cu-last" className={`${input} border-gray-200`} value={form.last_name} onChange={set('last_name')} autoComplete="off" />
                <FieldError msg={errors.last_name} />
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <CardHeader
              title="Password"
              subtitle="8+ characters, not too common, not all numbers."
              action={
                <button type="button" onClick={generate} className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-purple-200 bg-purple-50 text-purple-700 text-xs font-semibold hover:bg-purple-100">
                  <Wand2 className="w-3.5 h-3.5" /> Generate
                </button>
              }
            />
            <div className="p-4 sm:p-6">
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="cu-password"
                  aria-label="Password"
                  type={showPassword ? 'text' : 'password'}
                  className={`${input} pl-10 pr-11 font-mono ${errors.password ? 'border-red-300' : 'border-gray-200'}`}
                  value={form.password}
                  onChange={set('password')}
                  autoComplete="new-password"
                />
                <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-400 hover:text-gray-700" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <FieldError msg={errors.password} />
            </div>
          </AdminCard>

          <AdminCard>
            <CardHeader title="Access" />
            <div className="p-4 sm:p-6 grid sm:grid-cols-2 gap-3">
              <Choice active={!isAdmin} onClick={() => setIsAdmin(false)} icon={<UserIcon className="w-4 h-4" />} title="Regular user" text="Uses the app for their own money only." />
              <Choice active={isAdmin} onClick={() => setIsAdmin(true)} icon={<ShieldCheck className="w-4 h-4" />} title="Admin" text="Superuser: full access to this admin panel." />
            </div>
            {isAdmin && (
              <p className="mx-4 sm:mx-6 -mt-1 mb-4 sm:mb-6 px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                Admins can see every user, suspend and delete accounts, restore trash, create users and make other admins.
              </p>
            )}
          </AdminCard>

          <AdminCard>
            <label className="flex items-start gap-3 p-4 sm:p-6 cursor-pointer">
              <input type="checkbox" checked={requireVerification} onChange={(e) => setRequireVerification(e.target.checked)} className="mt-1 w-4 h-4 accent-purple-600" />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                  <MailCheck className="w-4 h-4 text-purple-600" /> Ask them to confirm their email
                </span>
                <span className="block text-xs text-gray-500 mt-0.5">
                  Off: the account works right away. On: at their first sign-in they get a 6-digit code by email before they can use the app.
                </span>
              </span>
            </label>
          </AdminCard>
        </div>

        {/* Summary + submit (sticky on desktop) */}
        <AdminCard className="p-5 lg:sticky lg:top-20">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Summary</p>
          <div className="mt-3 flex items-center gap-3">
            <Avatar name={[form.first_name, form.last_name].filter(Boolean).join(' ') || form.username || '?'} />
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 truncate">{[form.first_name, form.last_name].filter(Boolean).join(' ') || form.username || 'New user'}</p>
              <p className="text-xs text-gray-500 truncate">{form.email || 'No email yet'}</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            <li className="flex items-center justify-between gap-2">
              <span className="text-gray-500">Access</span>
              <span className={`font-medium ${isAdmin ? 'text-purple-700' : 'text-gray-900'}`}>{isAdmin ? 'Admin' : 'Regular user'}</span>
            </li>
            <li className="flex items-center justify-between gap-2">
              <span className="text-gray-500">First sign-in</span>
              <span className="font-medium text-gray-900">{requireVerification ? 'Email code' : 'Ready now'}</span>
            </li>
          </ul>
          <button
            type="submit"
            disabled={saving}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold shadow-sm hover:shadow disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            {saving ? 'Creating…' : isAdmin ? 'Create admin' : 'Create user'}
          </button>
        </AdminCard>
      </form>
    </div>
  );
}
