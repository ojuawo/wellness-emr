import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Activity, Lock } from 'lucide-react';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/auth.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Pass the user object to our Context
        login(data.user);
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      console.error("Login failed:", err);
      setError('Network error. Could not reach the server.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-clinical-gray flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="bg-clinical-blue p-6 text-center">
          <Activity className="h-10 w-10 text-white mx-auto mb-2" />
          <h1 className="text-2xl font-bold text-white tracking-tight">Wellness EMR</h1>
          <p className="text-blue-100 text-sm mt-1">Authorized Clinical Personnel Only</p>
        </div>
        
        <div className="p-8">
          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4 border border-red-100">{error}</div>}
          
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Doctor Email</label>
              <input 
                type="email" required
                className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-clinical-blue outline-none transition-shadow"
                value={email} onChange={e => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input 
                type="password" required
                className="w-full p-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-clinical-blue outline-none transition-shadow"
                value={password} onChange={e => setPassword(e.target.value)}
              />
            </div>
            
            <button 
              type="submit" disabled={isLoading}
              className="w-full flex justify-center items-center gap-2 bg-clinical-dark text-white py-3 rounded-lg hover:bg-black transition-colors font-medium mt-2"
            >
              <Lock className="h-4 w-4" />
              {isLoading ? 'Authenticating...' : 'Secure Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}