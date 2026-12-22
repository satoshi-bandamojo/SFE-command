import React, { useState } from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { LOGIN_BACKDROP_URL } from '../../services/seedData';

interface LoginViewProps {
  theme: 'dark' | 'light';
  authError?: string | null;
  onToggleTheme: () => void;
  onSignIn: (email: string, password: string) => Promise<string | null>;
}

export const LoginView: React.FC<LoginViewProps> = ({
  theme,
  authError,
  onToggleTheme,
  onSignIn,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Enter your authorized workspace email.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    setError('');
    const signInError = await onSignIn(normalizedEmail, password);
    setSubmitting(false);
    if (signInError) {
      setError(signInError);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50 dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100">
      <div className="relative hidden lg:flex lg:col-span-6 flex-col justify-between p-12 overflow-hidden bg-[#0A101B] text-slate-100">
        <img
          src={LOGIN_BACKDROP_URL}
          alt="Space Float Engine corporate headquarters architecture"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080D16] via-[#0A111D]/70 to-[#0A111D]/55" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="h-9 w-9 rounded-md bg-sky-500/15 border border-sky-400/40 flex items-center justify-center">
            <span className="font-display font-bold text-sm text-sky-300 tracking-tight">SF</span>
          </div>
          <span className="font-display text-lg font-semibold tracking-tight text-white">
            SFE Command
          </span>
        </div>
        <div className="relative z-10 max-w-md space-y-5">
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white text-balance">
            Operational command for Space Float Engine.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Secure, server-authenticated access for the three authorized SFE leadership accounts.
          </p>
        </div>
        <p className="relative z-10 text-xs text-slate-400">
          Space Float Engine · Internal Operations System
        </p>
      </div>

      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:invisible">
            <div className="h-8 w-8 rounded-md bg-sky-500/15 border border-sky-500/35 flex items-center justify-center">
              <span className="font-display font-bold text-xs text-sky-600 dark:text-sky-300">SF</span>
            </div>
            <span className="font-display font-semibold text-base">SFE Command</span>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-md border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="mx-auto w-full max-w-md py-10">
          <div className="mb-8">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              Sign in to workspace
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Enter your authorized email and password.
            </p>
          </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label
                  htmlFor="sfe-email"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Authorized workspace email
                </label>
                <input
                  id="sfe-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setError('');
                  }}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
              </div>
              <div>
                <label
                  htmlFor="sfe-password"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="sfe-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError('');
                  }}
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
                />
              </div>

              {(error || authError) && (
                <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                  {error || authError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white transition-colors cursor-pointer"
              >
                <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                If you lose your password, contact Administration.
              </p>
            </form>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Access is restricted to the three authorized SFE leadership accounts. Application roles
          are enforced by Supabase authentication and row-level security.
        </p>
      </div>
    </div>
  );
};
