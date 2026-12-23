import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getToken, request, setToken } from '../api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const applyAuth = useCallback((payload) => {
    if (payload?.token) {
      setToken(payload.token);
      setTokenState(payload.token);
    }
    if (payload?.user) setUser(payload.user);
  }, []);

  useEffect(() => {
    let active = true;
    const stored = getToken();
    if (!stored) {
      setLoading(false);
      return undefined;
    }
    request('/auth/me', { token: stored })
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) {
          setToken('');
          setTokenState('');
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const login = useCallback(
    async (email, password) => {
      const data = await request('/auth/login', { method: 'POST', body: { email, password }, token: '' });
      applyAuth(data);
      return data.user;
    },
    [applyAuth]
  );

  const register = useCallback(
    async (form) => {
      const data = await request('/auth/register', { method: 'POST', body: form, token: '' });
      applyAuth(data);
      return data.user;
    },
    [applyAuth]
  );

  const loginWithToken = useCallback(
    async (nextToken) => {
      const data = await request('/auth/me', { token: nextToken });
      applyAuth({ token: nextToken, user: data.user });
      return data.user;
    },
    [applyAuth]
  );

  const logout = useCallback(() => {
    setToken('');
    setTokenState('');
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (patch) => {
    const data = await request('/auth/me', { method: 'PATCH', body: patch });
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user),
      isStaff: user?.role === 'admin' || user?.role === 'agent',
      login,
      register,
      loginWithToken,
      logout,
      updateProfile,
    }),
    [user, token, loading, login, register, loginWithToken, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth должен использоваться внутри AuthProvider');
  return context;
}
