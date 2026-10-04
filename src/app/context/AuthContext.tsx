import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api, tokens, getStoredUser, storeUser, ApiUser, AUTH_EXPIRED_EVENT } from '../lib/api';

interface AuthContextType {
  user: ApiUser | null;
  isAuthenticated: boolean;
  login: (emailOrUsername: string, password: string) => Promise<void>;
  completeLogin: (access: string, refresh: string, user: ApiUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ApiUser | null>(() => (tokens.access ? getStoredUser() : null));

  const completeLogin = useCallback((access: string, refresh: string, u: ApiUser) => {
    tokens.set(access, refresh);
    storeUser(u);
    setUser(u);
  }, []);

  const login = useCallback(
    async (emailOrUsername: string, password: string) => {
      const data = await api.login(emailOrUsername, password);
      completeLogin(data.access, data.refresh, data.user);
    },
    [completeLogin],
  );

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

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, completeLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
