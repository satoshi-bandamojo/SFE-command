import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus } from 'lucide-react';
import {
  PerformanceDimensionKey,
  PerformancePeriod,
  PerformanceReview,
  Profile,
  SFEDataStore,
} from '../../types/sfe';
import { computeReviewSummary, formatShortDate } from '../../utils/calculations';
import { Avatar } from '../shared/Avatar';
import { Modal } from '../shared/Modal';

interface PerformanceViewProps {
  store: SFEDataStore;
  currentUser: Profile;
  onAddReview: (review: Omit<PerformanceReview, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onChallengeReview: (reviewId: string, note: string) => void;
  onAcknowledgeReview: (reviewId: string) => void;
}

export const PerformanceView: React.FC<PerformanceViewProps> = ({
  store,
  currentUser,
  onAddReview,
  onChallengeReview,
  onAcknowledgeReview,
}) => {
  const [periodFilter, setPeriodFilter] = useState<'all' | PerformancePeriod>('all');
  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(
    store.performanceReviews[0]?.id ?? null
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [challengeInput, setChallengeInput] = useState('');

  const defaultScores: Record<PerformanceDimensionKey, number> = {
    workCompletion: 4,
    deliverableQuality: 4,
    timeliness: 4,
    ownership: 4,
    initiative: 4,
    collaboration: 4,
    objectiveContribution: 4,
    reportingConsistency: 4,
  };

  const [newReview, setNewReview] = useState({
    profileId: currentUser.id,
    period: 'weekly' as PerformancePeriod,
    periodLabel: 'Week 51 · Dec 2026',
    selfSummary: '',
    reviewerFeedback: '',
    strengths: '',
    improvementAreas: '',
    commercialOrOperationalValue: '',
    dependencyNote: '',
    selfScores: { ...defaultScores },
    reviewerScores: { ...defaultScores },
  });

  const filtered = useMemo(
    () =>
      store.performanceReviews.filter(
        (r) => periodFilter === 'all' || r.period === periodFilter
      ),
    [store.performanceReviews, periodFilter]
  );

  const selectedReview = store.performanceReviews.find((r) => r.id === selectedReviewId) ?? null;

  const chartData = useMemo(() => {
    if (!selectedReview) return [];
    const shortLabels: Record<PerformanceDimensionKey, string> = {
      workCompletion: 'Completion',
      deliverableQuality: 'Quality',
      timeliness: 'Timeliness',
      ownership: 'Ownership',
      initiative: 'Initiative',
      collaboration: 'Collab',
      objectiveContribution: 'Objectives',
      reportingConsistency: 'Reporting',
    };
    return store.settings.performanceWeights.map((w) => ({
      dimension: shortLabels[w.key] ?? w.label,
      Self: selectedReview.selfScores[w.key] ?? 0,
      Reviewer: selectedReview.reviewerScores[w.key] ?? 0,
    }));
  }, [selectedReview, store.settings.performanceWeights]);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReview.periodLabel.trim() || !newReview.selfSummary.trim()) return;
    onAddReview({
      profileId: newReview.profileId,
      reviewerId: currentUser.id,
      period: newReview.period,
      periodLabel: newReview.periodLabel.trim(),
      reviewDate: '2026-12-20',
      selfScores: newReview.selfScores,
      reviewerScores: newReview.reviewerScores,
      selfSummary: newReview.selfSummary.trim(),
      reviewerFeedback: newReview.reviewerFeedback.trim() || 'Pending detailed reviewer feedback.',
      strengths: newReview.strengths.trim() || 'To be documented during review session.',
      improvementAreas: newReview.improvementAreas.trim() || 'To be documented during review session.',
      commercialOrOperationalValue:
        newReview.commercialOrOperationalValue.trim() || 'Recorded via linked work orders and evidence.',
      dependencyNote: newReview.dependencyNote.trim() || 'None noted.',
      status: 'submitted',
    });
    setCreateOpen(false);
    setNewReview((prev) => ({
      ...prev,
      selfSummary: '',
      reviewerFeedback: '',
      strengths: '',
      improvementAreas: '',
      commercialOrOperationalValue: '',
      dependencyNote: '',
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Performance &amp; Contribution Evaluation
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Objective multi-dimensional evaluation across complexity, quality, timeliness, and value delivered — never task count alone or lines of code.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          New Evaluation
        </button>
      </div>

      {/* Equal compensation separation notice */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-slate-100/70 dark:bg-[#0F1623] px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <span className="font-semibold text-slate-900 dark:text-slate-100">Governance note: </span>
        {store.settings.equalCompensationPolicyNote}
      </div>

      {/* Period segmented filter */}
      <div className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70">
        {([
          { id: 'all', label: 'All Periods' },
          { id: 'weekly', label: 'Weekly' },
          { id: 'monthly', label: 'Monthly' },
          { id: 'quarterly', label: 'Quarterly' },
          { id: 'annual', label: 'Annual' },
        ] as Array<{ id: 'all' | PerformancePeriod; label: string }>).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriodFilter(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              periodFilter === tab.id
                ? 'bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Historical evaluations list */}
        <div className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] divide-y divide-slate-200 dark:divide-slate-800/80">
          {filtered.length === 0 ? (
            <p className="p-6 text-xs text-slate-500 dark:text-slate-400">
              No evaluations recorded for this period yet.
            </p>
          ) : (
            filtered.map((rev) => {
              const profile = store.profiles.find((p) => p.id === rev.profileId);
              const score = computeReviewSummary(rev, store.settings.performanceWeights);
              const active = rev.id === selectedReviewId;
              return (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => setSelectedReviewId(rev.id)}
                  className={`w-full p-4 text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-50/70 dark:bg-sky-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-[#131C2B]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Avatar src={profile?.avatarUrl} name={profile?.fullName ?? 'Member'} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {profile?.fullName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        {rev.period} · {rev.periodLabel} · {rev.status}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {score.reviewerScore.toFixed(2)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">/ 5.00</p>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Selected review detail */}
        <div className="lg:col-span-8 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-6 space-y-6">
          {!selectedReview ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select an evaluation record to inspect dimension weights, evidence, and feedback.
            </p>
          ) : (
            (() => {
              const profile = store.profiles.find((p) => p.id === selectedReview.profileId);
              const reviewer = store.profiles.find((p) => p.id === selectedReview.reviewerId);
              const summary = computeReviewSummary(selectedReview, store.settings.performanceWeights);
              return (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 capitalize tabular-nums">
                        {selectedReview.period} evaluation · {selectedReview.periodLabel} · {formatShortDate(selectedReview.reviewDate)}
                      </p>
                      <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                        {profile?.fullName}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Reviewer: {reviewer?.fullName} · Status: {selectedReview.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-6 tabular-nums">
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Self Weighted</p>
                        <p className="font-mono text-xl font-semibold text-slate-700 dark:text-slate-300">
                          {summary.selfScore.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">Reviewer Weighted</p>
                        <p className="font-mono text-xl font-semibold text-sky-700 dark:text-sky-400">
                          {summary.reviewerScore.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Chart comparing Self vs Reviewer across 8 weighted dimensions */}
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                        <XAxis dataKey="dimension" interval={0} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            border: '1px solid #334155',
                            borderRadius: '6px',
                            fontSize: '12px',
                            color: '#F8FAFC',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="Self" fill="#64748B" radius={[3, 3, 0, 0]} maxBarSize={24} />
                        <Bar dataKey="Reviewer" fill="#0EA5E9" radius={[3, 3, 0, 0]} maxBarSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Narrative feedback */}
                  <div className="grid sm:grid-cols-2 gap-5 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs leading-relaxed">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Self-assessment summary</p>
                      <p className="text-slate-600 dark:text-slate-300">{selectedReview.selfSummary}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Reviewer feedback</p>
                      <p className="text-slate-600 dark:text-slate-300">{selectedReview.reviewerFeedback}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Strengths</p>
                      <p className="text-slate-600 dark:text-slate-300">{selectedReview.strengths}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Areas requiring improvement</p>
                      <p className="text-slate-600 dark:text-slate-300">{selectedReview.improvementAreas}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Commercial / operational value</p>
                      <p className="text-slate-600 dark:text-slate-300">{selectedReview.commercialOrOperationalValue}</p>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mb-1">External dependency note</p>
                      <p className="text-slate-600 dark:text-slate-300">{selectedReview.dependencyNote}</p>
                    </div>
                  </div>

                  {selectedReview.challengeNote && (
                    <div className="pt-3 border-t border-amber-500/30 text-xs">
                      <p className="font-semibold text-amber-700 dark:text-amber-400">
                        Employee explanation / challenge recorded
                      </p>
                      <p className="text-slate-700 dark:text-slate-300 mt-1">
                        {selectedReview.challengeNote}
                      </p>
                    </div>
                  )}

                  {/* Acknowledge / Challenge actions */}
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={challengeInput}
                        onChange={(e) => setChallengeInput(e.target.value)}
                        placeholder="Add context, explanation, or challenge evaluation..."
                        className="flex-1 px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!challengeInput.trim()) return;
                          onChallengeReview(selectedReview.id, challengeInput.trim());
                          setChallengeInput('');
                        }}
                        className="px-3.5 py-2 text-xs font-medium rounded-md border border-amber-500/60 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer whitespace-nowrap"
                      >
                        Record Explanation / Challenge
                      </button>
                      {selectedReview.status !== 'acknowledged' && (
                        <button
                          type="button"
                          onClick={() => onAcknowledgeReview(selectedReview.id)}
                          className="px-3.5 py-2 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer whitespace-nowrap"
                        >
                          Acknowledge
                        </button>
                      )}
                    </div>
                  </div>
                </>
              );
            })()
          )}
        </div>
      </div>

      {/* Create Evaluation Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Performance Evaluation"
        subtitle="Scores use the 8 configurable weighted dimensions in Settings"
        size="xl"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pr-member" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Team member
              </label>
              <select
                id="pr-member"
                value={newReview.profileId}
                onChange={(e) => setNewReview({ ...newReview, profileId: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                {store.profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pr-period" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Evaluation period
              </label>
              <select
                id="pr-period"
                value={newReview.period}
                onChange={(e) => setNewReview({ ...newReview, period: e.target.value as PerformancePeriod })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annual">Annual</option>
              </select>
            </div>
            <div>
              <label htmlFor="pr-label" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Period label
              </label>
              <input
                id="pr-label"
                type="text"
                required
                value={newReview.periodLabel}
                onChange={(e) => setNewReview({ ...newReview, periodLabel: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>

          <div className="border-y border-slate-200 dark:border-slate-800 py-4 space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              8 Evaluation Dimensions (1.0 – 5.0)
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {store.settings.performanceWeights.map((w) => (
                <div key={w.key} className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-slate-700 dark:text-slate-300 truncate">
                    {w.label} <span className="font-mono text-slate-400">({w.weightPercent}%)</span>
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min="1"
                      max="5"
                      step="0.1"
                      aria-label={`${w.label} self score`}
                      value={newReview.selfScores[w.key]}
                      onChange={(e) =>
                        setNewReview({
                          ...newReview,
                          selfScores: { ...newReview.selfScores, [w.key]: Number(e.target.value) },
                        })
                      }
                      className="w-14 px-2 py-1 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
                    />
                    <input
                      type="number"
                      min="1"
                      max="5"
                      step="0.1"
                      aria-label={`${w.label} reviewer score`}
                      value={newReview.reviewerScores[w.key]}
                      onChange={(e) =>
                        setNewReview({
                          ...newReview,
                          reviewerScores: { ...newReview.reviewerScores, [w.key]: Number(e.target.value) },
                        })
                      }
                      className="w-14 px-2 py-1 text-xs font-mono rounded border border-sky-500/60 bg-white dark:bg-[#0A0F18]"
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              Left input: Self score · Right input (blue border): Reviewer score
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pr-self" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Self-assessment summary
              </label>
              <textarea
                id="pr-self"
                rows={3}
                required
                value={newReview.selfSummary}
                onChange={(e) => setNewReview({ ...newReview, selfSummary: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="pr-rev" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Reviewer feedback
              </label>
              <textarea
                id="pr-rev"
                rows={3}
                value={newReview.reviewerFeedback}
                onChange={(e) => setNewReview({ ...newReview, reviewerFeedback: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pr-val" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Commercial or operational value
              </label>
              <input
                id="pr-val"
                type="text"
                value={newReview.commercialOrOperationalValue}
                onChange={(e) => setNewReview({ ...newReview, commercialOrOperationalValue: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="pr-dep" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                External dependencies affecting timelines
              </label>
              <input
                id="pr-dep"
                type="text"
                value={newReview.dependencyNote}
                onChange={(e) => setNewReview({ ...newReview, dependencyNote: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Save Evaluation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
