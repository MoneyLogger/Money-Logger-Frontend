import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, ApiError, errorMessage } from '../../lib/api';
import { AuthSplit, PasswordInput, authButton, authInput, authLabel, authLink } from './AuthSplit';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { CaptchaError, useRecaptcha } from '../../lib/recaptcha';

export function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const captcha = useRecaptcha('login');

  const from = (location.state as { from?: string } | null)?.from || '/';
  if (isAuthenticated) return <Navigate to={from} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const token = await captcha.getToken();
      await login(email.trim(), password, token);
      toast.success('Welcome back!');
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.data?.code === 'email_not_verified') {
        const { user_id, email: userEmail } = err.data;
        toast.info('Please verify your email first. We sent you a new code.');
        api.resendOtp({ user_id }).catch(() => {});
        navigate(`/verify-email?user_id=${user_id}&email=${encodeURIComponent(userEmail)}`);
      } else {
        setError(err instanceof CaptchaError ? err.message : errorMessage(err));
      }
    } finally {
      captcha.reset();
      setLoading(false);
    }
  };

  return (
    <AuthSplit title="Welcome Back" subtitle="Sign in to manage your finances.">
      {error && <div className="mb-[18px] px-3.5 py-3 rounded-[10px] bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[0.85rem]">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="mb-[18px]">
          <label htmlFor="login-email" className={authLabel}>
            Email or Username
          </label>
          <input
            id="login-email"
            className={authInput}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email or username"
            autoComplete="username"
            required
            autoFocus
          />
        </div>
        <div className="mb-[18px]">
          <label htmlFor="login-password" className={authLabel}>
            Password
          </label>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />
        </div>
        <div className="flex justify-end mb-[22px]">
          <Link to="/forgot-password" className="text-[#9333ea] text-[0.85rem] font-medium hover:opacity-70">
            Forgot Password?
          </Link>
        </div>
        {captcha.widget}
        <button type="submit" disabled={loading} className={authButton}>
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
        {captcha.notice}
      </form>

      <GoogleSignInButton redirectTo={from} text="signin_with" />

      <p className="text-center mt-7 text-[#64748b] text-[0.9rem]">
        Don't have an account?{' '}
        <Link to="/signup" className={authLink}>
          Create Account
        </Link>
      </p>
    </AuthSplit>
  );
}
