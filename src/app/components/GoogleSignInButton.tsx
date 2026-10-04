import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { api, errorMessage } from '../lib/api';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const GSI_SRC = 'https://accounts.google.com/gsi/client';

declare global {
  interface Window {
    google?: any;
  }
}

let gsiLoader: Promise<void> | null = null;

function loadGsi(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!gsiLoader) {
    gsiLoader = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gsiLoader = null;
        reject(new Error('Could not load Google sign-in.'));
      };
      document.head.appendChild(script);
    });
  }
  return gsiLoader;
}

/** Renders Google's sign-in button; hidden when VITE_GOOGLE_CLIENT_ID isn't set. */
export function GoogleSignInButton({ redirectTo = '/', text = 'signin_with' }: { redirectTo?: string; text?: 'signin_with' | 'signup_with' | 'continue_with' }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { completeLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    loadGsi()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: async ({ credential }: { credential: string }) => {
            try {
              const data = await api.google(credential);
              completeLogin(data.tokens.access, data.tokens.refresh, data.user);
              toast.success(data.message);
              navigate(redirectTo, { replace: true });
            } catch (err) {
              toast.error(errorMessage(err));
            }
          },
        });
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: containerRef.current.offsetWidth || 320,
        });
      })
      .catch((err) => toast.error(errorMessage(err)));

    return () => {
      cancelled = true;
    };
  }, [completeLogin, navigate, redirectTo, text]);

  if (!CLIENT_ID) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-xs text-gray-400">
        <div className="h-px flex-1 bg-gray-200" />
        OR
        <div className="h-px flex-1 bg-gray-200" />
      </div>
      <div ref={containerRef} className="flex justify-center" />
    </div>
  );
}
