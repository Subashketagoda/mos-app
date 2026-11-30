import React, { useState } from 'react';
import { Lock, LogIn } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

interface StaffAuthGateProps {
  onSuccess: () => void;
}

export const StaffAuthGate: React.FC<StaffAuthGateProps> = ({ onSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setLoading(true);
    setError(null);
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (authErr) {
      setError(authErr.message);
      return;
    }
    onSuccess();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F6F2] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#E6E2D8] bg-white p-6 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-black shadow-xs">
            <img
              src={`${import.meta.env.BASE_URL}mosphere-logo.png`}
              alt="Mosphere logo"
              className="h-14 w-14 object-contain"
            />
          </div>
          <h1 className="mt-4 text-lg font-bold text-zinc-900">Mosphere Staff Desk</h1>
          <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
            <Lock className="h-3 w-3" />
            <span>Authorized salon staff only</span>
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Staff Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@mosphere.lk"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-[#1F4E46] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1F4E46] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#163A34] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            <span>{loading ? 'Signing in...' : 'Sign In to Desk'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
