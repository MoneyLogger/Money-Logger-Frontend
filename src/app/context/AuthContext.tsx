import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api, tokens, getStoredUser, storeUser, ApiUser, AUTH_EXPIRED_EVENT } from '../lib/api';
import { identifyClarityUser } from '../lib/clarity';

interface AuthContextType {
  user: ApiUser | null;
  isAuthenticated: boolean;
  login: (emailOrUsername: string, password: string, recaptchaToken?: string) => Promise<void>;
  /** Merge fresh fields (e.g. after a profile edit) into the signed-in user. */
  updateUser: (patch: Partial<ApiUser>) => void;
  completeLogin: (access: string, refresh: string, user: ApiUser) => void;
  logout: () => Promise<void>;
  /** True once the start-up profile refresh has finished (or wasn't needed). */
  profileChecked: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(() => (tokens.access ? getStoredUser() : null));
  const [profileChecked, setProfileChecked] = useState(() => !tokens.access);

  const completeLogin = useCallback((access: string, refresh: string, u: ApiUser) => {
    tokens.set(access, refresh);
    storeUser(u);
    setUser(u);
  }, []);

  const login = useCallback(
    async (emailOrUsername: string, password: string, recaptchaToken?: string) => {
      const data = await api.login(emailOrUsername, password, recaptchaToken);
      completeLogin(data.access, data.refresh, data.user);
    },
    [completeLogin],
  );

  const updateUser = useCallback((patch: Partial<ApiUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, ...patch };
      storeUser(merged);
      return merged;
    });
  }, []);

  // Session analytics: tie the session to the numeric account id (no email / name).
  useEffect(() => {
    identifyClarityUser(user?.id);
  }, [user?.id]);

  const logout = useCallback(async () => {
    const refresh = tokens.refresh;
    if (refresh) {
      try {
        await api.logout(refresh);
      } catch {
        // Token may already be invalid; clear locally either way.
      }
    }
    tokens.clear();
    setUser(null);
  }, []);

  // Refresh the stored user on start-up so newer fields (e.g. is_admin) are current
  // even for sessions saved before they existed.
  useEffect(() => {
    if (!tokens.access) return setProfileChecked(true);
    api
      .getProfile()
      .then(({ user: fresh }) => {
        setUser((prev) => {
          if (!prev) return prev;
          const merged = { ...prev, ...fresh };
          storeUser(merged);
          return merged;
        });
      })
      .catch(() => {
        // Offline or token issue: keep the stored user; the API layer handles expiry.
      })
      .finally(() => setProfileChecked(true));
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, completeLogin, updateUser, logout, profileChecked }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
