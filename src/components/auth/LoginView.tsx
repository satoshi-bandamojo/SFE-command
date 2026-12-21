import React, { useState } from 'react';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { Profile, Role } from '../../types/sfe';
import { LOGIN_BACKDROP_URL } from '../../services/seedData';
import { Avatar } from '../shared/Avatar';

interface LoginViewProps {
  profiles: Profile[];
  roles: Role[];
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onLogin: (profileId: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  profiles,
  roles,
  theme,
  onToggleTheme,
  onLogin,
}) => {
  const [selectedId, setSelectedId] = useState<string>(profiles[0]?.id ?? '');
  const [passcode, setPasscode] = useState('sfe-demo');
  const [error, setError] = useState('');

  const activeProfile = profiles.find((p) => p.id === selectedId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProfile) {
      setError('Select an authorized workspace profile to continue.');
      return;
    }
    if (!passcode.trim()) {
      setError('Enter your workspace passcode to continue.');
      return;
    }
    if (passcode.trim() !== activeProfile.demoPasscode) {
      setError('Passcode not recognized. Use "sfe-demo" for the demonstration environment.');
      return;
    }
    setError('');
    onLogin(activeProfile.id);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50 dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100">
      {/* Left architectural brand panel */}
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
            Central governance, cross-department work orders, objective performance records,
            client delivery coordination, and financial accountability across Digital Solutions
            and Products &amp; Innovation.
          </p>
          <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-6 text-xs">
            <div>
              <p className="text-slate-400">Operating Target</p>
              <p className="mt-1 font-mono tabular-nums text-sm font-medium text-white">$1.0M USD</p>
            </div>
            <div>
              <p className="text-slate-400">Timezone</p>
              <p className="mt-1 text-sm font-medium text-white">Africa/Blantyre</p>
            </div>
            <div>
              <p className="text-slate-400">Divisions</p>
              <p className="mt-1 text-sm font-medium text-white">2 Active</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Space Float Engine · Internal Operations System · Demonstration Environment
        </p>
      </div>

      {/* Right sign-in panel */}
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
              Select a founding leadership account to enter the seeded demonstration workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <fieldset className="space-y-2.5">
              <legend className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Select leadership role
              </legend>
              {profiles.map((profile) => {
                const role = roles.find((r) => r.id === profile.roleId);
                const selected = profile.id === selectedId;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(profile.id);
                      setError('');
                    }}
                    className={`w-full flex items-center gap-3.5 p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-sky-600 dark:border-sky-500 bg-sky-50/70 dark:bg-sky-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1623] hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <Avatar src={profile.avatarUrl} name={profile.fullName} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {profile.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {role?.title ?? profile.jobTitle} · {profile.email}
                      </p>
                    </div>
                  </button>
                );
              })}
            </fieldset>

            <div>
              <label
                htmlFor="sfe-passcode"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
              >
                Workspace passcode
              </label>
              <input
                id="sfe-passcode"
                type="password"
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  setError('');
                }}
                placeholder="sfe-demo"
                className="w-full px-3.5 py-2.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500"
              />
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Demo passcode: <span className="font-mono text-slate-700 dark:text-slate-300">sfe-demo</span>
              </p>
            </div>

            {error && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer"
            >
              <span>Enter SFE Command</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Note: Application roles control operational permissions inside SFE Command and do not
          confer legal board-director status or equity ownership. Data shown uses clearly marked
          local demonstration records prepared for future Supabase integration.
        </p>
      </div>
    </div>
  );
};
