import { useState } from 'react';
import { X, LogIn, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/auth';
import { api } from '../services/api';
import { useNavigate } from 'react-router-dom';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const navigate = useNavigate();

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError(null);
    setIsLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });
      const data = res.data as {
        accessToken?: string;
        token?: string;
        user?: { email?: string };
        role?: string;
      };
      const token = data.accessToken ?? data.token;
      if (!token) {
        throw new Error('No token in response');
      }
      setAuth(token, data.user?.email ?? email, data.role);
      onClose();
      navigate(data.role === 'INSTRUCTOR' || data.role === 'ADMIN' ? '/instructor' : '/');
    } catch (err: unknown) {
      const ax = err as {
        response?: { data?: { code?: string; details?: { fields?: { email?: string; password?: string } } } };
        message?: string;
      };
      const respData = ax.response?.data;
      if (respData?.code === 'VALIDATION_ERROR' && respData?.details?.fields) {
        setFieldErrors(respData.details.fields);
      } else if (respData?.code === 'INVALID_CREDENTIALS' || respData?.code === 'AUTH_INVALID_CREDENTIALS') {
        setGeneralError('Incorrect email or password');
      } else {
        setGeneralError(ax.message ?? 'Sign-in failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md mx-4 bg-white rounded-2xl shadow-2xl p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-100"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-stone-900">Sign in</h2>
          <p className="text-mist text-sm mt-2">Welcome back</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              className={`w-full px-4 py-3 rounded-xl border bg-white shadow-sm outline-none transition focus:ring-2 focus:ring-emerald-950/15 ${fieldErrors.email ? 'border-red-400 focus:border-red-400' : 'border-stone-200 focus:border-stone-400'}`}
              placeholder="your@email.com"
              required
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
              }}
              className={`w-full px-4 py-3 rounded-xl border bg-white shadow-sm outline-none transition focus:ring-2 focus:ring-emerald-950/15 ${fieldErrors.password ? 'border-red-400 focus:border-red-400' : 'border-stone-200 focus:border-stone-400'}`}
              placeholder="••••••••"
              required
            />
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          {generalError && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{generalError}</p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-emerald-900 text-white rounded-xl font-medium hover:bg-emerald-800 disabled:opacity-50 transition flex items-center justify-center gap-2"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            {isLoading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-sm text-mist mt-6">
          New here?
          <button onClick={() => { onClose(); navigate('/register'); }} className="text-emerald-700 font-medium hover:text-emerald-900 ml-1">
            Create an account
          </button>
        </p>
      </div>
    </div>
  );
}
