import { loadPublicConfig } from './publicConfig';

/**
 * Microsoft Clarity (heatmaps and session recordings).
 * - The project id comes from the backend (GET /api/config/); nothing loads without it.
 * - Skipped on localhost so your own testing doesn't pollute the data
 *   (add ?clarity=1 to the URL once to test it locally).
 * - Money pages are masked with data-clarity-mask (see Layout / AdminLayout), so
 *   recordings never show amounts, notes or names.
 * - Users are identified by their numeric id only, never by email or name.
 */

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

let started = false;

function isLocal() {
  const h = window.location.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.localhost');
}

export async function initClarity() {
  if (started || typeof window === 'undefined') return;
  const forced = new URLSearchParams(window.location.search).get('clarity') === '1';
  if (forced) sessionStorage.setItem('ml-clarity', '1');
  if (isLocal() && sessionStorage.getItem('ml-clarity') !== '1') return;

  const config = await loadPublicConfig();
  const id = config?.clarity_project_id?.trim();
  if (!id || started) return;
  started = true;

  // Official Clarity bootstrap: queue calls until the script arrives.
  const c: ClarityFn =
    window.clarity ||
    Object.assign(
      (...args: unknown[]) => {
        (c.q = c.q || []).push(args);
      },
      { q: [] as unknown[][] },
    );
  window.clarity = c;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

/** Tie the session to the signed-in account (numeric id only). */
export function identifyClarityUser(userId: number | null | undefined) {
  if (!started || !window.clarity) return;
  if (userId) window.clarity('identify', String(userId));
}
