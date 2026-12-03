import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, ApiError, errorMessage } from '../../lib/api';
import { AuthSplit, PasswordInput, authButton, authInput, authLabel, authLink } from './AuthSplit';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { CaptchaError, useRecaptcha } from '../../lib/recaptcha';

type Field = 'username' | 'email' | 'password' | 'confirm_password';

export function Signup() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<Record<Field, string>>({ username: '', email: '', password: '', confirm_password: '' });
  const [agreed, setAgreed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field | 'error', string>>>({});
  const [loading, setLoading] = useState(false);
  const captcha = useRecaptcha('signup');

  if (isAuthenticated) return <Navigate to="/" replace />;

  const set = (key: Field) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      setFieldErrors({ confirm_password: 'Passwords do not match.' });
      return;
    }
    if (!agreed) {
      setFieldErrors({ error: 'Please accept the Terms of Service & Privacy Policy.' });
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      const recaptcha_token = await captcha.getToken();
      const data = await api.signup({ ...form, username: form.username.trim(), email: form.email.trim(), recaptcha_token });
      toast.success(data.message);
      navigate(`/verify-email?user_id=${data.user_id}&email=${encodeURIComponent(data.email)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.data && !err.data.error) {
        const errs: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.data)) errs[k] = Array.isArray(v) ? String(v[0]) : String(v);
        setFieldErrors(errs);
      } else {
        setFieldErrors({ error: err instanceof CaptchaError ? err.message : errorMessage(err) });
      }
    } finally {
      captcha.reset();
      setLoading(false);
    }
  };

  const err = (key: Field) => fieldErrors[key] && <p className="mt-1.5 text-[0.8rem] text-[#dc2626]">{fieldErrors[key]}</p>;

  return (
    <AuthSplit title="Create Account" subtitle="Start tracking your money in minutes. We'll email you a 6-digit code to verify it." wide>
      {fieldErrors.error && (
        <div className="mb-[18px] px-3.5 py-3 rounded-[10px] bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[0.85rem]">{fieldErrors.error}</div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-[18px]">
          <div className="mb-4">
            <label htmlFor="su-username" className={authLabel}>
              Username
            </label>
            <input id="su-username" className={authInput} value={form.username} onChange={set('username')} placeholder="e.g. priya_s" autoComplete="username" required autoFocus />
            {err('username')}
          </div>
          <div className="mb-4">
            <label htmlFor="su-email" className={authLabel}>
              Email Address
            </label>
            <input id="su-email" type="email" className={authInput} value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" required />
            {err('email')}
          </div>
          <div className="mb-4">
            <label htmlFor="su-password" className={authLabel}>
              Password
            </label>
            <PasswordInput id="su-password" value={form.password} onChange={set('password')} placeholder="At least 8 characters" autoComplete="new-password" required />
            <p className="mt-1.5 text-[0.75rem] text-[#94a3b8]">8+ characters, not too common or all-numeric.</p>
            {err('password')}
          </div>
          <div className="mb-4">
            <label htmlFor="su-confirm" className={authLabel}>
              Confirm Password
            </label>
            <PasswordInput id="su-confirm" value={form.confirm_password} onChange={set('confirm_password')} placeholder="Re-enter password" autoComplete="new-password" required />
            {err('confirm_password')}
          </div>
        </div>

        <label className="flex items-start gap-2.5 mb-[22px] text-[0.85rem] text-[#64748b] cursor-pointer">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#9333ea]" />
          <span>I agree to the Terms of Service &amp; Privacy Policy</span>
        </label>

        {captcha.widget}
        <button type="submit" disabled={loading} className={authButton}>
          {loading ? 'Creating account…' : 'Create Account'}
        </button>
        {captcha.notice}
      </form>

      <GoogleSignInButton redirectTo="/" text="signup_with" />

      <p className="text-center mt-7 text-[#64748b] text-[0.9rem]">
        Already have an account?{' '}
        <Link to="/login" className={authLink}>
          Sign In
        </Link>
      </p>
    </AuthSplit>
  );
}
