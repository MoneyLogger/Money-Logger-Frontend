import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Loader2, MailX, MailCheck, AlertTriangle } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { BrandLogo } from '../components/BrandLogo';

/** Opened from the "Unsubscribe" link in announcement emails. No sign-in needed. */
export function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [state, setState] = useState<'working' | 'unsubscribed' | 'subscribed' | 'error'>('working');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  const apply = async (subscribe: boolean) => {
    setBusy(true);
    try {
      const res = await api.unsubscribe(token, subscribe);
      setEmail(res.email);
      setState(res.email_updates ? 'subscribed' : 'unsubscribed');
    } catch (err) {
      setError(errorMessage(err));
      setState('error');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!token) {
      setError('This unsubscribe link is incomplete.');
      setState('error');
      return;
    }
    apply(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/90 backdrop-blur rounded-3xl shadow-xl border border-white p-6 sm:p-8 text-center">
        <Link to="/welcome" className="inline-flex items-center gap-2 mb-6">
          <BrandLogo className="w-10 h-10" />
          <span className="font-bold text-lg bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Money Logger</span>
        </Link>

        {state === 'working' && (
          <div className="py-6 flex flex-col items-center gap-3 text-gray-500">
            <Loader2 className="w-7 h-7 animate-spin text-purple-500" /> Updating your email preferences…
          </div>
        )}

        {state === 'unsubscribed' && (
          <>
            <div className="mx-auto w-14 h-14 rounded-2xl bg-gray-100 text-gray-600 flex items-center justify-center mb-4">
              <MailX className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">You're unsubscribed</h1>
            <p className="text-sm text-gray-500 mt-2">
              {email ? <strong className="text-gray-700">{email}</strong> : 'You'} won't get Money Logger announcement emails any more. Important
              account notices (like security alerts) will still arrive.
            </p>
            <button
              onClick={() => apply(true)}
              disabled={busy}
              className="mt-6 inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:border-purple-300 hover:text-purple-700 disabled:opacity-50"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />} Oops, keep me subscribed
            </button>
          </>
        )}

        {state === 'subscribed' && (
          <>
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <MailCheck className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">You're subscribed again</h1>
            <p className="text-sm text-gray-500 mt-2">We'll keep you posted about new features and tips.</p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center h-10 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-sm font-semibold"
            >
              Open Money Logger
            </Link>
          </>
        )}

        {state === 'error' && (
          <>
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">Couldn't update your preferences</h1>
            <p className="text-sm text-gray-500 mt-2">{error}</p>
            <p className="text-sm text-gray-500 mt-2">You can also turn email updates off from the profile menu inside the app.</p>
          </>
        )}
      </div>
    </div>
  );
}
