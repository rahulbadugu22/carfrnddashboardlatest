import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../api';

const AuthContext = createContext(null);

const USER_CACHE_KEY = 'carfrnd_dashboard_user_cache';

function readCachedUser() {
  try {
    const token = getStoredToken();
    if (!token) return null;
    const raw = localStorage.getItem(USER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUser(u) {
  try {
    if (u) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(u));
    else localStorage.removeItem(USER_CACHE_KEY);
  } catch {}
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readCachedUser());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()) && !readCachedUser());

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      writeCachedUser(null);
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await api.me();
      writeCachedUser(data.user);
      setUser(data.user);
      return data.user;
    } catch (err) {
      if (err?.status === 401 || err?.status === 403 || !readCachedUser()) {
        setStoredToken('');
        writeCachedUser(null);
        setUser(null);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (identifier, password) => {
    const data = await api.login(identifier, password);
    setStoredToken(data.token);
    writeCachedUser(data.user);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setStoredToken('');
    writeCachedUser(null);
    setUser(null);
  };

  const hasPermission = useCallback(
    (perm) => Boolean(user?.permissions?.includes(perm)),
    [user]
  );

  const hasAnyPermission = useCallback(
    (...perms) => perms.some((p) => Boolean(user?.permissions?.includes(p))),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{ user, loading, login, logout, refreshUser, hasPermission, hasAnyPermission }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
