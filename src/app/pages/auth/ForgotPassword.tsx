import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { api, errorMessage } from '../../lib/api';
import { AuthShell, authButton, authInput } from './AuthShell';
import { CaptchaError, useRecaptcha } from '../../lib/recaptcha';

export function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const captcha = useRecaptcha('forgot_password');

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = await captcha.getToken();
      const data = await api.forgotPassword(email.trim(), token);
      toast.success(data.message);
      setStep('reset');
    } catch (err) {
      toast.error(err instanceof CaptchaError ? err.message : errorMessage(err));
    } finally {
      captcha.reset();
      setLoading(false);
    }
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const data = await api.resetPassword({ email: email.trim(), otp: otp.trim(), new_password: password, confirm_password: confirm });
      toast.success(data.message);
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    try {
      const data = await api.resendOtp({ email: email.trim() });
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <AuthShell
      title="Reset password"
      subtitle={step === 'email' ? "Enter your email and we'll send you a code" : `Enter the code sent to ${email}`}
    >
      {step === 'email' ? (
        <form onSubmit={requestCode} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input type="email" className={authInput} value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          {captcha.widget}
          <button type="submit" disabled={loading} className={authButton}>
            {loading ? 'Sending…' : 'Send code'}
          </button>
          {captcha.notice}
        </form>
      ) : (
        <form onSubmit={resetPassword} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Verification code</label>
            <input
              className={`${authInput} tracking-widest`}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">New password</label>
            <input type="password" className={authInput} value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Confirm new password</label>
            <input type="password" className={authInput} value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" />
          </div>
          <button type="submit" disabled={loading} className={authButton}>
            {loading ? 'Resetting…' : 'Reset password'}
          </button>
          <button type="button" onClick={resend} className="w-full text-sm text-blue-600 hover:underline">
            Resend code
          </button>
        </form>
      )}
      <p className="text-center text-sm text-gray-600 mt-6">
        <Link to="/login" className="text-blue-600 font-medium hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  );
}
