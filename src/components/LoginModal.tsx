import { FormEvent, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, UserCheck, X } from 'lucide-react';
import { COLLEGE_INFO } from '../data/collegeData';
import { CollegeBanner } from './CollegeBanner';

interface LoginModalProps {
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<string | null>;
}

export function LoginModal({ onClose, onLogin }: LoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const failure = await onLogin(email, password);
    setBusy(false);
    if (failure) return setError(failure);
    onClose();
  };

  const field =
    'w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B365D]/30 focus:border-[#1B365D]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="erp-login-heading"
    >
      <div className="relative w-full max-w-lg bg-white border border-slate-200 rounded-lg overflow-hidden my-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login window"
          className="absolute right-4 top-4 z-10 p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="border-b border-slate-200 bg-[#F8F9FB] px-6 py-4">
          <CollegeBanner compact className="rounded-md" />
        </div>

        <div className="p-6 sm:p-8">
          <h2 id="erp-login-heading" className="font-serif text-2xl font-semibold text-slate-900">
            Sign in to PRGC ERP
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Use the email and password given to you by the college. Your workspace opens automatically.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="erp-email" className="block text-xs font-medium text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input id="erp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" className={field} />
              </div>
            </div>

            <div>
              <label htmlFor="erp-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input id="erp-password" type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={field} />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div role="alert" className="px-3 py-2 text-xs text-[#8B1E24] bg-[#FDF3F3] border border-[#8B1E24]/20 rounded-md">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Signing in…' : 'Sign In to Workspace'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 pt-4 border-t border-slate-200 text-xs text-slate-500">
            Forgot your password? Ask the college office to reset it: {COLLEGE_INFO.phone} · {COLLEGE_INFO.email}
          </p>
        </div>
      </div>
    </div>
  );
}
