import React, { useState } from 'react';
import { ArrowRight, Eye, Lock, LogIn, ShieldCheck, User } from 'lucide-react';
import { getSupabaseClient } from '../lib/supabase';

interface StaffAuthGateProps {
  onSuccess: () => void;
  onStaffEnter: (staffName: string) => void;
}

export const StaffAuthGate: React.FC<StaffAuthGateProps> = ({
  onSuccess,
  onStaffEnter,
}) => {
  const [mode, setMode] = useState<'choose' | 'staff' | 'admin'>('choose');
  const [staffName, setStaffName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdminLogin = async (e: React.FormEvent) => {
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

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = staffName.trim();
    if (!trimmed) return;
    onStaffEnter(trimmed);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#09090B] px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#111114] p-6 shadow-2xl">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-zinc-800 bg-black p-1 shadow-sm">
            <img
              src={`${import.meta.env.BASE_URL}mosphere-logo.png`}
              alt="Mosphere logo"
              className="h-full w-full object-contain"
            />
          </div>
          <h1 className="mt-4 text-lg font-bold text-white">Mosphere Staff Desk</h1>
          <p className="mt-0.5 text-xs text-zinc-400">Grab Life · Salon Bookings</p>
        </div>

        {/* Step 1: Choose Admin or Staff */}
        {mode === 'choose' && (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode('staff');
              }}
              className="group flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-[#18181B] p-4 text-left transition-all hover:border-emerald-500/50 hover:bg-emerald-500/10"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <Eye className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Staff</p>
                  <p className="text-xs text-zinc-400">Enter your name to view bookings</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-400" />
            </button>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode('admin');
              }}
              className="group flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-[#18181B] p-4 text-left transition-all hover:border-zinc-600 hover:bg-zinc-800/80"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-zinc-950">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Admin</p>
                  <p className="text-xs text-zinc-400">Manage bookings & staff (Password)</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
            </button>
          </div>
        )}

        {/* Step 2A: Staff Name-Only Entry (No Password) */}
        {mode === 'staff' && (
          <form onSubmit={handleStaffSubmit} className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <User className="h-3.5 w-3.5" />
                Staff View-Only Access
              </span>
              <button
                type="button"
                onClick={() => setMode('choose')}
                className="text-xs font-medium text-zinc-400 hover:text-white"
              >
                ← Back
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-zinc-300">
                Your Name
              </label>
              <input
                type="text"
                required
                autoFocus
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="e.g. Nimali"
                className="w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
            >
              <span>View Bookings</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {/* Step 2B: Admin Login (Password Required) */}
        {mode === 'admin' && (
          <form onSubmit={handleAdminLogin} className="mt-6 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                <Lock className="h-3.5 w-3.5" />
                Admin Sign In
              </span>
              <button
                type="button"
                onClick={() => setMode('choose')}
                className="text-xs font-medium text-zinc-400 hover:text-white"
              >
                ← Back
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Admin Email
              </label>
              <input
                type="email"
                required
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@mosphere.lk"
                className="w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-300">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-700 bg-[#18181B] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              <span>{loading ? 'Signing in...' : 'Sign In as Admin'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
