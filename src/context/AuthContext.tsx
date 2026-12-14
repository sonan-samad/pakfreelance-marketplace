import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Wallet } from '../types/index.ts';

interface AuthContextType {
  user: User | null;
  token: string | null;
  wallet: Wallet | null;
  unreadCount: number;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (data: any) => Promise<boolean>;
  logout: () => void;
  switchDemoUser: (role: 'freelancer' | 'client' | 'admin', email?: string) => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  wallet: null,
  unreadCount: 0,
  isLoading: true,
  login: async () => false,
  register: async () => false,
  logout: () => {},
  switchDemoUser: async () => {},
  refreshAuth: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('pakfreelance_token'));
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchCurrentUser = async (currentToken: string) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setWallet(data.wallet);
        setUnreadCount(data.unreadNotificationsCount || 0);
      } else {
        localStorage.removeItem('pakfreelance_token');
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      console.error('Fetch me error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCurrentUser(token);
    } else {
      // Default to Ahmed Khan (Freelancer) for instant active exploration if no token is saved
      switchDemoUser('freelancer', 'ahmed.khan@pakfreelance.pk');
    }
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Login failed');
      }
      const data = await res.json();
      localStorage.setItem('pakfreelance_token', data.token);
      setToken(data.token);
      setUser(data.user);
      await fetchCurrentUser(data.token);
      return true;
    } catch (err) {
      console.error('Login error:', err);
      return false;
    }
  };

  const register = async (formData: any): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Registration failed');
      }
      const data = await res.json();
      localStorage.setItem('pakfreelance_token', data.token);
      setToken(data.token);
      setUser(data.user);
      await fetchCurrentUser(data.token);
      return true;
    } catch (err) {
      console.error('Registration error:', err);
      return false;
    }
  };

  const logout = () => {
    localStorage.removeItem('pakfreelance_token');
    setToken(null);
    setUser(null);
    setWallet(null);
  };

  const switchDemoUser = async (role: 'freelancer' | 'client' | 'admin', specificEmail?: string) => {
    setIsLoading(true);
    let email = specificEmail;
    let password = 'Pakistan123!';

    if (!email) {
      if (role === 'admin') {
        email = 'admin@pakfreelance.pk';
        password = 'AdminPass123!';
      } else if (role === 'client') {
        email = 'usman.sheikh@techcorp.pk';
      } else {
        email = 'ahmed.khan@pakfreelance.pk';
      }
    } else if (email === 'admin@pakfreelance.pk') {
      password = 'AdminPass123!';
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('pakfreelance_token', data.token);
        setToken(data.token);
        setUser(data.user);
        await fetchCurrentUser(data.token);
      }
    } catch (e) {
      console.error('Demo switch error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshAuth = async () => {
    if (token) {
      await fetchCurrentUser(token);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        wallet,
        unreadCount,
        isLoading,
        login,
        register,
        logout,
        switchDemoUser,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
