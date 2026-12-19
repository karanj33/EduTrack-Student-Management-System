import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { authService } from '../services/authService';
import {
  clearAuthSession,
  getAuthToken,
  setAuthSession,
  setUnauthorizedHandler,
} from '../services/api';

const AuthContext = createContext(null);

/** Session is restored from tab-scoped storage, then verified by the API. */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const sessionVersionRef = useRef(0);

  const resetAuthState = useCallback(() => {
    sessionVersionRef.current += 1;
    clearAuthSession();
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      resetAuthState();
    });
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [resetAuthState]);

  useEffect(() => {
    let active = true;
    const restoreVersion = sessionVersionRef.current;

    const restoreSession = async () => {
      const storedToken = getAuthToken();
      if (!storedToken) {
        if (active && sessionVersionRef.current === restoreVersion) {
          setToken(null);
          setUser(null);
          setLoading(false);
        }
        return;
      }

      // Sync token into memory and Axios defaults before verifying with /auth/me.
      setAuthSession(storedToken);
      if (active && sessionVersionRef.current === restoreVersion) {
        setToken(storedToken);
      }

      try {
        const data = await authService.me();
        if (active && sessionVersionRef.current === restoreVersion) {
          setAuthSession(storedToken, data.user);
          setUser(data.user);
        }
      } catch {
        if (sessionVersionRef.current === restoreVersion) {
          clearAuthSession();
          if (active) {
            setToken(null);
            setUser(null);
          }
        }
      } finally {
        if (active && sessionVersionRef.current === restoreVersion) {
          setLoading(false);
        }
      }
    };

    restoreSession();
    return () => { active = false; };
  }, []);

  const login = async (email, password) => {
    const data = await authService.login(email, password);
    if (!data?.token || !data?.user) {
      throw new Error('Login response did not include a token and user.');
    }
    sessionVersionRef.current += 1;
    setAuthSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    setLoading(false);
    return data.user;
  };

  const logout = () => {
    resetAuthState();
  };

  const refreshUser = async () => {
    const activeToken = getAuthToken();
    if (!activeToken) {
      resetAuthState();
      throw new Error('Session expired. Please sign in again.');
    }
    const data = await authService.me();
    setAuthSession(activeToken, data.user);
    setToken(activeToken);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
