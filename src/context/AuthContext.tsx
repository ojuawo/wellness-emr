import { createContext, useContext, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

// Define our new MySQL User shape
export interface DbUser {
  id: string;
  email: string;
}

interface AuthContextType {
  currentUser: DbUser | null;
  login: (user: DbUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({ 
  currentUser: null, 
  login: () => {}, 
  logout: () => {} 
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<DbUser | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, check if we have a saved session
  useEffect(() => {
    const savedUser = localStorage.getItem('emr_user');
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = (user: DbUser) => {
    localStorage.setItem('emr_user', JSON.stringify(user));
    setCurrentUser(user);
  };

  const logout = () => {
    localStorage.removeItem('emr_user');
    setCurrentUser(null);
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-clinical-gray">
        <Loader2 className="animate-spin text-clinical-blue h-10 w-10" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ currentUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};