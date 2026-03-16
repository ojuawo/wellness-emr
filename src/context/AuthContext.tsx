import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

// Use the exact properties your PHP backend is sending
export interface DbUser {
  id: string;
  email: string;
  role?: 'admin' | 'doctor' | 'receptionist';
}

interface AuthContextType {
  currentUser: DbUser | null;
  login: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<DbUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Check if user is already logged in on page refresh
  useEffect(() => {
    const storedUser = localStorage.getItem('emr_user');
    if (storedUser) {
      setCurrentUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email: string, pass: string) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/auth.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass })
      });
      
      const data = await res.json();
      
      if (data.success && data.user) {
        setCurrentUser(data.user);
        // Save to local storage so they don't get logged out on refresh
        localStorage.setItem('emr_user', JSON.stringify(data.user));
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Invalid credentials' };
      }
    } catch (err) {
      console.error("Auth error:", err);
      return { success: false, error: 'Server connection failed' };
    }
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('emr_user');
  };

  const value = { currentUser, login, logout, loading };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}