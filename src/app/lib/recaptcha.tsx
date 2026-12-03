import { useCallback, useEffect, useRef, useState } from 'react';
import { usePublicConfig } from './publicConfig';

/**
 * Google reCAPTCHA for the sign-in, sign-up and forgot-password forms.
 * The site key and version (v2 checkbox / v3 invisible) come from the backend
 * (GET /api/config/). When reCAPTCHA is off there, this renders nothing and
 * getToken() resolves to undefined.
 */

interface Grecaptcha {
  ready: (cb: () => void) => void;
  execute: (siteKey: string, opts: { action: string }) => Promise<string>;
  render: (el: HTMLElement, opts: Record<string, unknown>) => number;
  getResponse: (id?: number) => string;
  reset: (id?: number) => void;
}

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
    __mlRecaptchaLoaded?: () => void;
  }
}

let scriptPromise: Promise<Grecaptcha> | null = null;

function loadScript(siteKey: string, version: string): Promise<Grecaptcha> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    window.__mlRecaptchaLoaded = () => resolve(window.grecaptcha!);
    const s = document.createElement('script');
    s.src =
      version === 'v3'
        ? `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}&onload=__mlRecaptchaLoaded`
        : 'https://www.google.com/recaptcha/api.js?render=explicit&onload=__mlRecaptchaLoaded';
    s.async = true;
    s.defer = true;
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('Could not load reCAPTCHA. Check your connection and try again.'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export class CaptchaError extends Error {}

export function useRecaptcha(action: string) {
  const config = usePublicConfig();
  const rc = config?.recaptcha;
  const enabled = !!(rc?.enabled && rc.site_key);
  const v3 = rc?.version === 'v3';
  const boxRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<number | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!enabled || !rc) return;
    let alive = true;
    loadScript(rc.site_key, rc.version)
      .then((g) => {
        if (!alive || v3 || !boxRef.current || widgetId.current !== null) return;
        widgetId.current = g.render(boxRef.current, { sitekey: rc.site_key });
      })
      .catch((e: Error) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [enabled, rc, v3]);

  /** A fresh token to send as `recaptcha_token`, or undefined when captcha is off. */
  const getToken = useCallback(async (): Promise<string | undefined> => {
    if (!enabled || !rc) return undefined;
    let g: Grecaptcha;
    try {
      g = await loadScript(rc.site_key, rc.version);
    } catch (e) {
      throw new CaptchaError((e as Error).message);
    }
    if (v3) {
      return new Promise<string>((resolve, reject) =>
        g.ready(() => g.execute(rc.site_key, { action }).then(resolve, () => reject(new CaptchaError('Captcha check failed. Please try again.')))),
      );
    }
    const token = widgetId.current !== null ? g.getResponse(widgetId.current) : '';
    if (!token) throw new CaptchaError('Please tick “I’m not a robot”.');
    return token;
  }, [enabled, rc, v3, action]);

  /** v2 tokens work once: clear the checkbox after each submit. */
  const reset = useCallback(() => {
    if (!v3 && widgetId.current !== null) window.grecaptcha?.reset(widgetId.current);
  }, [v3]);

  /** v3: small text shown under the submit button (replaces Google's floating badge). */
  const notice =
    enabled && v3 ? (
      <p className="mt-4 text-center text-[0.7rem] leading-snug text-[#94a3b8]">
        Protected by reCAPTCHA. Google{' '}
        <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" className="underline">
          Privacy
        </a>{' '}
        &amp;{' '}
        <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer" className="underline">
          Terms
        </a>{' '}
        apply.
      </p>
    ) : null;

  /** v2: the "I'm not a robot" checkbox, shown above the submit button. */
  const widget =
    enabled && !v3 ? (
      <div className="mb-[18px] flex flex-col items-center">
        <div ref={boxRef} className="min-h-[78px] max-w-full overflow-hidden" />
        {loadError && <p className="mt-1 text-[0.8rem] text-[#dc2626]">{loadError}</p>}
      </div>
    ) : null;

  return { enabled, widget, notice, getToken, reset };
}
