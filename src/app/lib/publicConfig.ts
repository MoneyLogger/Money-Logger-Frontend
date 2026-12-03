import { useEffect, useState } from 'react';
import { request } from './api';

/** Public (non-secret) settings from the backend: GET /api/config/. */
export interface PublicConfig {
  recaptcha: { enabled: boolean; site_key: string; version: string; enforced: boolean };
  clarity_project_id: string;
}

const KEY = 'ml-public-config';
let cached: PublicConfig | null = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PublicConfig) : null;
  } catch {
    return null;
  }
})();
let inflight: Promise<PublicConfig | null> | null = null;

export function loadPublicConfig(): Promise<PublicConfig | null> {
  if (!inflight) {
    inflight = request<PublicConfig>('/api/config/', { auth: false })
      .then((cfg) => {
        cached = cfg;
        try {
          localStorage.setItem(KEY, JSON.stringify(cfg));
        } catch {
          /* storage full or blocked */
        }
        return cfg;
      })
      .catch(() => cached);
  }
  return inflight;
}

export function usePublicConfig() {
  const [config, setConfig] = useState<PublicConfig | null>(cached);
  useEffect(() => {
    let alive = true;
    loadPublicConfig().then((c) => alive && setConfig(c));
    return () => {
      alive = false;
    };
  }, []);
  return config;
}
