import React, { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import {
  CompanySettings,
  SFEDataStore,
  TargetMeasurementBasis,
} from '../../types/sfe';
import { SUPABASE_REFERENCE_SCHEMA } from '../../services/supabaseSchema';
import { dataService } from '../../services/dataService';
import { ConfirmDialog } from '../shared/ConfirmDialog';

interface SettingsViewProps {
  store: SFEDataStore;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onUpdateSettings: (patch: Partial<CompanySettings>) => void;
  onResetDemoData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  store,
  theme,
  onToggleTheme,
  onUpdateSettings,
  onResetDemoData,
}) => {
  const [targetInput, setTargetInput] = useState(String(store.settings.annualTargetUsd));
  const [savedNotice, setSavedNotice] = useState('');
  const [resetOpen, setResetOpen] = useState(false);

  const totalWeight = store.settings.performanceWeights.reduce(
    (acc, w) => acc + w.weightPercent,
    0
  );

  const handleSaveTarget = () => {
    const val = Number(targetInput);
    if (!Number.isFinite(val) || val <= 0) return;
    onUpdateSettings({ annualTargetUsd: val });
    setSavedNotice('Annual target updated.');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([dataService.exportJson(store)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sfe-command-backup-${store.settings.operatingYear}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Settings &amp; Configuration
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Configure company targets, measurement basis, evaluation weights, notifications, and Supabase-ready data architecture.
        </p>
      </div>

      {/* Annual Financial Target */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Annual Financial Target
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-target" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Target amount (USD)
            </label>
            <div className="flex gap-2">
              <input
                id="set-target"
                type="number"
                min="1000"
                step="1000"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="flex-1 px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
              <button
                type="button"
                onClick={handleSaveTarget}
                className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="set-basis" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Measurement basis
            </label>
            <select
              id="set-basis"
              value={store.settings.targetMeasurementBasis}
              onChange={(e) =>
                onUpdateSettings({
                  targetMeasurementBasis: e.target.value as TargetMeasurementBasis,
                })
              }
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            >
              <option value="collected">Collected revenue</option>
              <option value="invoiced">Invoiced revenue</option>
              <option value="contracted">Signed contracts</option>
            </select>
          </div>
        </div>
        {savedNotice && <p className="text-xs text-emerald-700 dark:text-emerald-400">{savedNotice}</p>}
      </section>

      {/* Evaluation Weights */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Performance Evaluation Weights
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Scores normalize automatically if total differs from 100%.
            </p>
          </div>
          <span className={`font-mono tabular-nums text-xs font-semibold ${totalWeight === 100 ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
            Total: {totalWeight}%
          </span>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {store.settings.performanceWeights.map((w) => (
            <div key={w.key} className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800/60">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100">{w.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{w.description}</p>
              </div>
              <input
                type="number"
                min="0"
                max="100"
                aria-label={`${w.label} weight percent`}
                value={w.weightPercent}
                onChange={(e) => {
                  const next = store.settings.performanceWeights.map((item) =>
                    item.key === w.key
                      ? { ...item, weightPercent: Math.max(0, Number(e.target.value) || 0) }
                      : item
                  );
                  onUpdateSettings({ performanceWeights: next });
                }}
                className="w-16 px-2 py-1 text-xs font-mono text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Appearance & Notification Preferences */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Preferences
        </h2>
        <div className="flex items-center justify-between text-xs py-2 border-b border-slate-200 dark:border-slate-800/80">
          <span>Interface theme ({theme === 'dark' ? 'Dark' : 'Light'})</span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-3 py-1.5 font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Toggle to {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
        <div className="space-y-2 text-xs">
          {[
            { key: 'reportingReminders', label: 'Non-critical reporting reminders' },
            { key: 'meetingReminders', label: 'Upcoming meeting reminders' },
            { key: 'announcements', label: 'Company announcements' },
          ].map((pref) => (
            <label key={pref.key} className="flex items-center justify-between py-1 cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">{pref.label}</span>
              <input
                type="checkbox"
                checked={store.settings.notificationPrefs[pref.key as keyof typeof store.settings.notificationPrefs]}
                onChange={(e) =>
                  onUpdateSettings({
                    notificationPrefs: {
                      ...store.settings.notificationPrefs,
                      [pref.key]: e.target.checked,
                    },
                  })
                }
              />
            </label>
          ))}
        </div>
      </section>

      {/* Supabase Data Blueprint & Local Controls */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Data Layer &amp; Supabase Readiness
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              All UI modules read from a decoupled repository layer prepared for Supabase PostgreSQL + RLS.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-rose-500/50 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </div>
        </div>
        <pre className="p-4 rounded-md bg-slate-950 text-slate-200 text-[11px] font-mono overflow-x-auto max-h-56 leading-relaxed">
          {SUPABASE_REFERENCE_SCHEMA}
        </pre>
      </section>

      <ConfirmDialog
        open={resetOpen}
        title="Reset Demonstration Data"
        message="This will clear all local changes you have made and restore the original seeded Space Float Engine demonstration records."
        confirmLabel="Reset Data"
        onConfirm={onResetDemoData}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
};
