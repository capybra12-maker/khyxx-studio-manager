import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, LogOut, ShieldAlert } from 'lucide-react';
import type { StaffSession } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';

interface StaffAuthGateProps {
  requiredRole: 'employee' | 'admin';
  session: StaffSession | null;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToClient: () => void;
}

export function StaffAuthGate({
  requiredRole,
  session,
  onSignIn,
  onSignOut,
  onBackToClient,
}: StaffAuthGateProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const label = requiredRole === 'admin' ? 'Admin' : 'Employee';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onSignIn(email.trim(), password);
      setPassword('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Invalid email or password. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  // Signed in as Employee trying to open Admin
  if (session && requiredRole === 'admin' && session.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white rounded-2xl border border-[#ebe4ed] p-6 sm:p-8 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#fdeceb] text-[#9b2c2c] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#2b1f2d]">
              Admin Access Required
            </h2>
            <p className="text-xs sm:text-sm text-[#746377] mt-1">
              You&apos;re signed in as <strong>{session.email}</strong> (Employee).
              Please switch to an Admin account to open the tracker and settings.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white text-sm font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign out & switch account
            </button>
            <button
              type="button"
              onClick={onBackToClient}
              className="py-2 px-4 rounded-xl text-xs font-semibold text-[#6c5c70] hover:bg-[#f4eef6] cursor-pointer"
            >
              Back to Client Booking
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-2xl border border-[#ebe4ed] p-6 sm:p-8 shadow-sm space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#f1e9f4] text-[#6d4674] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-[#2b1f2d]">{label} Sign In</h2>
          <p className="text-xs sm:text-sm text-[#746377]">
            Protected staff area. Enter your {label.toLowerCase()} account email
            and password to continue.
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="rounded-xl bg-[#fef6dc] border border-[#f4df9b] px-3.5 py-2.5 text-xs text-[#8a610a]">
            Running in local Demo Mode without Supabase keys. Connect Supabase to
            enforce real password login.
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-[#fdeceb] border border-[#f5c7c4] px-3.5 py-2.5 text-xs text-[#9b2c2c]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="staff-email"
              className="block text-xs font-semibold text-[#4e3c52] mb-1.5"
            >
              Email address
            </label>
            <input
              id="staff-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@khyxxdigitals.com"
              className="w-full rounded-xl border border-[#ded3e2] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
            />
          </div>

          <div>
            <label
              htmlFor="staff-password"
              className="block text-xs font-semibold text-[#4e3c52] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="staff-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-[#ded3e2] pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6d4674]/30 focus:border-[#6d4674]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#86748b] hover:text-[#362038] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-[#6d4674] hover:bg-[#5a3960] text-white text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Signing in…' : `Sign in as ${label}`}
          </button>
        </form>

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={onBackToClient}
            className="text-xs font-semibold text-[#756478] hover:text-[#362038] cursor-pointer"
          >
            ← Back to Client Booking
          </button>
        </div>
      </div>
    </div>
  );
}
