import { FormEvent, useState } from 'react';

interface ChangePasswordProps {
  required: boolean; // first sign-in with a temporary password
  onSave: (password: string) => Promise<string | null>;
  onClose: () => void;
  onLogout: () => void;
}

export function ChangePassword({ required, onSave, onClose, onLogout }: ChangePasswordProps) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 10) return setError('Use at least 10 characters.');
    if (password !== repeat) return setError('The two passwords do not match.');
    setBusy(true);
    const failure = await onSave(password);
    setBusy(false);
    if (failure) return setError(failure);
    onClose();
  };

  const field = 'w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="password-heading">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 id="password-heading" className="font-serif text-xl font-semibold text-slate-900">
          {required ? 'Choose your own password' : 'Change password'}
        </h2>
        {required && (
          <p className="text-sm text-slate-600">
            You signed in with a temporary password. Set a private one to continue.
          </p>
        )}
        <div>
          <label htmlFor="new-password" className="block text-xs font-medium text-slate-700 mb-1">New password</label>
          <input id="new-password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="repeat-password" className="block text-xs font-medium text-slate-700 mb-1">Repeat new password</label>
          <input id="repeat-password" type="password" autoComplete="new-password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} className={field} />
        </div>
        {error && <p role="alert" className="text-xs text-[#8B1E24]">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={required ? onLogout : onClose} className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md cursor-pointer">
            {required ? 'Sign Out' : 'Cancel'}
          </button>
          <button type="submit" disabled={busy} className="px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer disabled:opacity-60">
            {busy ? 'Saving…' : 'Save Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
