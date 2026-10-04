import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, ApiError, errorMessage } from '../../lib/api';
import { AuthShell, authButton, authInput } from './AuthShell';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';

export function Signup() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm_password: '' });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      setFieldErrors({ confirm_password: 'Passwords do not match.' });
      return;
    }
    setFieldErrors({});
    setLoading(true);
    try {
      const data = await api.signup({ ...form, username: form.username.trim(), email: form.email.trim() });
      toast.success(data.message);
      navigate(`/verify-email?user_id=${data.user_id}&email=${encodeURIComponent(data.email)}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.data && !err.data.error) {
        const errs: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.data)) errs[k] = Array.isArray(v) ? String(v[0]) : String(v);
        setFieldErrors(errs);
      }
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const field = (key: keyof typeof form, label: string, type = 'text', autoComplete?: string) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      <input type={type} className={authInput} value={form[key]} onChange={set(key)} required autoComplete={autoComplete} />
      {fieldErrors[key] && <p className="text-sm text-red-600 mt-1">{fieldErrors[key]}</p>}
    </div>
  );

  return (
    <AuthShell title="Create account" subtitle="We'll email you a 6-digit code to verify it">
      <form onSubmit={handleSubmit} className="space-y-5">
        {field('username', 'Username', 'text', 'username')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', 'Password', 'password', 'new-password')}
        {field('confirm_password', 'Confirm password', 'password', 'new-password')}
        <button type="submit" disabled={loading} className={authButton}>
          {loading ? 'Creating account…' : 'Sign up'}
        </button>
        <GoogleSignInButton redirectTo="/" text="signup_with" />
        <p className="text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
