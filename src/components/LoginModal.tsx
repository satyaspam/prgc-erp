import { FormEvent, useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, ShieldCheck, UserCheck, X } from 'lucide-react';
import { COLLEGE_INFO, DEMO_CREDENTIAL_PRESETS } from '../data/collegeData';
import { UserAccount, UserRole } from '../types/erp';
import { CollegeBanner } from './CollegeBanner';

interface LoginModalProps {
  open: boolean;
  initialRole?: UserRole;
  onClose: () => void;
  onLogin: (identifier: string, password: string) => { ok: boolean; error?: string; user?: UserAccount };
}

export function LoginModal({ open, initialRole, onClose, onLogin }: LoginModalProps) {
  const defaultPreset = DEMO_CREDENTIAL_PRESETS.find((p) => p.role === initialRole) ?? DEMO_CREDENTIAL_PRESETS[0];
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultPreset.role);
  const [identifier, setIdentifier] = useState(defaultPreset.email);
  const [password, setPassword] = useState(defaultPreset.password);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    const preset = DEMO_CREDENTIAL_PRESETS.find((p) => p.role === role);
    if (preset) {
      setIdentifier(preset.email);
      setPassword(preset.password);
      setError(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onLogin(identifier, password);
    if (!res.ok) {
      setError(res.error ?? 'Unable to sign in.');
      return;
    }
    setError(null);
    onClose();
  };

  const handleQuickEnter = (email: string, pass: string, role: UserRole) => {
    setSelectedRole(role);
    setIdentifier(email);
    setPassword(pass);
    setError(null);
    const res = onLogin(email, pass);
    if (res.ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="erp-login-heading"
    >
      <div className="relative w-full max-w-4xl bg-white border border-slate-200 rounded-lg overflow-hidden my-8">
        <button
          onClick={onClose}
          aria-label="Close login window"
          className="absolute right-4 top-4 z-10 p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="border-b border-slate-200 bg-[#F8F9FB] px-6 py-4">
          <CollegeBanner compact className="rounded-md" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Login Form */}
          <div className="lg:col-span-6 p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-slate-200">
            <div className="text-xs font-medium text-slate-500 mb-2">
              Unified Autonomous Portal · Prototype Access
            </div>
            <h2 id="erp-login-heading" className="font-serif text-2xl font-semibold text-slate-900">
              Sign in to PRGC ERP
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Access your Principal, Trainer, or Student workspace using email or official ID code.
            </p>

            {/* Role segmented selector */}
            <div className="mt-6 grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-md" role="tablist" aria-label="Select portal role">
              {DEMO_CREDENTIAL_PRESETS.map((preset) => {
                const active = selectedRole === preset.role;
                return (
                  <button
                    key={preset.role}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectRole(preset.role)}
                    className={`px-2 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#1B365D] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {preset.role === 'trainer' ? 'Trainer' : preset.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="erp-identifier" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email Address or ID Code
                </label>
                <div className="relative">
                  <UserCheck className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="erp-identifier"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. principal@prgc.edu.in or 23PRGC101"
                    autoComplete="username"
                    className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B365D]/30 focus:border-[#1B365D]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="erp-password" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    id="erp-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1B365D]/30 focus:border-[#1B365D]"
                  />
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
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md transition-colors cursor-pointer"
              >
                Sign In to Workspace
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-4 text-xs text-slate-500 leading-relaxed">
              This interactive prototype persists all edits locally in your browser so changes made by the Principal or Trainer reflect live in the Student view.
            </p>
          </div>

          {/* Demo Credentials Reference */}
          <div className="lg:col-span-6 p-6 sm:p-8 bg-[#F8F9FB]">
            <div className="flex items-center gap-2 text-xs font-medium text-[#1B365D] mb-2">
              <KeyRound className="h-4 w-4" />
              Prototype Login Credentials
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              Select any role to test immediately
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              You can type these manually or click “Enter Portal” directly.
            </p>

            <div className="mt-5 divide-y divide-slate-200 border border-slate-200 bg-white rounded-md">
              {DEMO_CREDENTIAL_PRESETS.map((cred) => (
                <div key={cred.role} className="p-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{cred.label}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{cred.name} · {cred.scope}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickEnter(cred.email, cred.password, cred.role)}
                      className="px-3 py-1.5 text-xs font-medium text-[#1B365D] border border-[#1B365D]/30 hover:bg-[#F0F4F9] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Enter Portal
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 pt-2 border-t border-slate-100 text-xs">
                    <div className="text-slate-600">
                      Email: <span className="font-mono text-slate-900">{cred.email}</span>
                    </div>
                    <div className="text-slate-600">
                      Password: <span className="font-mono text-slate-900">{cred.password}</span>
                    </div>
                    <div className="text-slate-600 sm:col-span-2">
                      ID / Roll Code: <span className="font-mono text-slate-900">{cred.idCode}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-start gap-2.5 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 text-[#166534] shrink-0 mt-0.5" />
              <span>
                Additional demo accounts: <span className="font-mono text-slate-800">ramesh.cs@prgc.edu.in</span> (pass: <span className="font-mono text-slate-800">trainer2026</span>) and <span className="font-mono text-slate-800">student2@prgc.edu.in</span> / <span className="font-mono text-slate-800">23PRGC102</span> (pass: <span className="font-mono text-slate-800">student2026</span>).
              </span>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 text-xs text-slate-500">
              Office Support: {COLLEGE_INFO.phone} · {COLLEGE_INFO.email}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
