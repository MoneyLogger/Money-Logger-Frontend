import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, ApiError, errorMessage } from '../../lib/api';
import { AuthShell, authButton, authInput } from './AuthShell';

export function VerifyEmail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const userId = Number(params.get('user_id'));
  const email = params.get('email') || '';
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!userId) {
    return (
      <AuthShell title="Verify email" subtitle="This link is missing account details">
        <Link to="/signup" className="text-blue-600 hover:underline">
          Back to sign up
        </Link>
      </AuthShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.verifyOtp(userId, otp.trim());
      completeLogin(data.tokens.access, data.tokens.refresh, data.user);
      toast.success(data.message);
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.data?.code === 'already_verified') {
        toast.info(err.message);
        navigate('/login', { replace: true });
      } else {
        toast.error(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      const data = await api.resendOtp({ user_id: userId });
      toast.success(data.message);
      setCooldown(60);
    } catch (err) {
      if (err instanceof ApiError && err.data?.retry_after) setCooldown(Number(err.data.retry_after));
      toast.error(errorMessage(err));
    }
  };

  return (
    <AuthShell title="Verify your email" subtitle={`Enter the 6-digit code we sent to ${email || 'your email'}`}>
      <form onSubmit={handleSubmit} className="space-y-5">
        <input
          className={`${authInput} text-center text-2xl tracking-[0.5em] font-bold`}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="••••••"
          required
        />
        <button type="submit" disabled={loading || otp.length !== 6} className={authButton}>
          {loading ? 'Verifying…' : 'Verify'}
        </button>
        <button
          type="button"
          onClick={handleResend}
          disabled={cooldown > 0}
          className="w-full text-sm text-blue-600 hover:underline disabled:text-gray-400 disabled:no-underline"
        >
          {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
        </button>
      </form>
    </AuthShell>
  );
}
