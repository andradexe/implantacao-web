import { createContext, useContext, useEffect, useState } from 'react';
import {
  api,
  clearStoredSession,
  getStoredToken,
  getStoredUser,
  setStoredSession,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      clearStoredSession();
    };
    window.addEventListener('dcx:unauthorized', handleUnauthorized);

    const token = getStoredToken();
    if (token) {
      api
        .get('/auth/me')
        .then((res) => {
          setUser(res.user);
          setStoredSession(token, res.user);
        })
        .catch(() => {
          handleUnauthorized();
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    return () => window.removeEventListener('dcx:unauthorized', handleUnauthorized);
  }, []);

  async function login(loginIdentifier, password) {
    const res = await api.post('/auth/login', { login: loginIdentifier, password });
    setStoredSession(res.token, res.user);
    setUser(res.user);
    return res.user;
  }

  function updateUser(nextUser) {
    setUser(nextUser);
    setStoredSession(getStoredToken(), nextUser);
  }

  function logout() {
    clearStoredSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
