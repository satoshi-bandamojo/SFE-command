import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import {
  CompanyDecision,
  Meeting,
  MeetingType,
  Profile,
  SFEDataStore,
} from '../../types/sfe';
import { formatShortDate } from '../../utils/calculations';
import { MEETING_TYPE_LABELS } from '../../utils/labels';
import { Modal } from '../shared/Modal';

interface MeetingsViewProps {
  store: SFEDataStore;
  currentUser: Profile;
  onAddMeeting: (meeting: Omit<Meeting, 'id' | 'createdAt'>) => void;
  onToggleActionStatus: (actionId: string) => void;
  onAddDecision: (decision: Omit<CompanyDecision, 'id' | 'code'>) => void;
}

export const MeetingsView: React.FC<MeetingsViewProps> = ({
  store,
  currentUser,
  onAddMeeting,
  onToggleActionStatus,
  onAddDecision,
}) => {
  const [tab, setTab] = useState<'meetings' | 'decisions' | 'schedule'>('meetings');
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [decisionModalOpen, setDecisionModalOpen] = useState(false);

  const [mForm, setMForm] = useState({
    title: '',
    type: 'weekly_planning' as MeetingType,
    date: '2026-12-28',
    startTime: '09:00',
    durationMinutes: '60',
    agendaText: '',
    objectivesText: '',
  });

  const [dForm, setDForm] = useState({
    title: '',
    category: 'governance' as CompanyDecision['category'],
    summary: '',
    rationale: '',
    effectiveDate: '2027-01-01',
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Meetings &amp; Governance
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Structured company meetings, action tracking, minutes, and permanent decision register. Default timezone: {store.settings.timezone}.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDecisionModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            Record Decision
          </button>
          <button
            type="button"
            onClick={() => setMeetingModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Schedule Meeting
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70">
        {([
          { id: 'meetings', label: 'Meetings & Action Items' },
          { id: 'decisions', label: `Decision Register (${store.companyDecisions.length})` },
          { id: 'schedule', label: 'Recurring Schedule' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              tab === t.id
                ? 'bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'meetings' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            {[...store.meetings]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((mtg) => {
                const minutes = store.meetingMinutes.find((mm) => mm.meetingId === mtg.id);
                const actions = store.meetingActions.filter((a) => a.meetingId === mtg.id);
                return (
                  <article
                    key={mtg.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatShortDate(mtg.date)} · {mtg.startTime} ({mtg.durationMinutes} min, {mtg.timezone}) · {MEETING_TYPE_LABELS[mtg.type]}
                        </p>
                        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                          {mtg.title}
                        </h2>
                      </div>
                      <span className="text-xs font-medium capitalize text-slate-600 dark:text-slate-300">
                        {mtg.status}
                      </span>
                    </div>

                    {mtg.agenda.length > 0 && (
                      <div className="text-xs text-slate-600 dark:text-slate-300">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Agenda</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {mtg.agenda.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {minutes && (
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 text-xs space-y-1.5">
                        <p className="font-semibold text-slate-800 dark:text-slate-200">
                          Meeting Minutes (prepared by {store.profiles.find((p) => p.id === minutes.preparedBy)?.shortName})
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {minutes.discussionNotes}
                        </p>
                      </div>
                    )}

                    {actions.length > 0 && (
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-1.5">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Action Items</p>
                        {actions.map((act) => (
                          <div key={act.id} className="flex items-center justify-between gap-3 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={act.status === 'done'}
                                onChange={() => onToggleActionStatus(act.id)}
                              />
                              <span className={act.status === 'done' ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}>
                                {act.title}
                              </span>
                            </label>
                            <span className="font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                              {store.profiles.find((p) => p.id === act.ownerId)?.shortName} · {formatShortDate(act.dueDate)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })}
          </div>

          <aside className="lg:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Open Action Items
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {store.meetingActions
                .filter((a) => a.status !== 'done')
                .map((act) => (
                  <div key={act.id} className="py-3 first:pt-0 last:pb-0 text-xs">
                    <p className="font-medium text-slate-900 dark:text-slate-100">{act.title}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                      {store.profiles.find((p) => p.id === act.ownerId)?.shortName} · Due {formatShortDate(act.dueDate)}
                    </p>
                  </div>
                ))}
            </div>
          </aside>
        </div>
      )}

      {tab === 'decisions' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] divide-y divide-slate-200 dark:divide-slate-800/80">
          {[...store.companyDecisions]
            .sort((a, b) => b.decisionDate.localeCompare(a.decisionDate))
            .map((dec) => (
              <article key={dec.id} className="p-6 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="font-mono font-medium text-sky-700 dark:text-sky-400">
                    {dec.code} · {dec.category}
                  </span>
                  <span>
                    Decided {formatShortDate(dec.decisionDate)} · Effective {formatShortDate(dec.effectiveDate)}
                  </span>
                </div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {dec.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {dec.summary}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rationale: {dec.rationale} · Approved by:{' '}
                  {dec.approvedByIds
                    .map((id) => store.profiles.find((p) => p.id === id)?.shortName ?? id)
                    .join(', ')}
                </p>
              </article>
            ))}
        </div>
      )}

      {tab === 'schedule' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6">Cadence</th>
                <th className="py-3 px-4">Meeting</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-6 text-right">Default Time ({store.settings.timezone})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80 text-xs">
              {store.settings.recurringSchedule.map((item) => (
                <tr key={item.id}>
                  <td className="py-3.5 px-6 font-medium text-slate-900 dark:text-slate-100">{item.cadence}</td>
                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">{item.title}</td>
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{MEETING_TYPE_LABELS[item.type]}</td>
                  <td className="py-3.5 px-6 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">{item.defaultTime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Schedule Meeting Modal */}
      <Modal open={meetingModalOpen} onClose={() => setMeetingModalOpen(false)} title="Schedule Meeting" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!mForm.title.trim()) return;
            onAddMeeting({
              title: mForm.title.trim(),
              type: mForm.type,
              date: mForm.date,
              startTime: mForm.startTime,
              durationMinutes: Number(mForm.durationMinutes) || 60,
              timezone: store.settings.timezone,
              objectives: mForm.objectivesText.split('\n').map((s) => s.trim()).filter(Boolean),
              agenda: mForm.agendaText.split('\n').map((s) => s.trim()).filter(Boolean),
              participants: store.profiles.map((p) => ({
                profileId: p.id,
                attendance: p.id === currentUser.id ? 'confirmed' : 'invited',
              })),
              attachmentNames: [],
              status: 'scheduled',
              createdBy: currentUser.id,
            });
            setMeetingModalOpen(false);
            setMForm({
              title: '',
              type: 'weekly_planning',
              date: '2026-12-28',
              startTime: '09:00',
              durationMinutes: '60',
              agendaText: '',
              objectivesText: '',
            });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="mtg-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Meeting title
            </label>
            <input
              id="mtg-title"
              type="text"
              required
              value={mForm.title}
              onChange={(e) => setMForm({ ...mForm, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="mtg-type" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Meeting type
              </label>
              <select
                id="mtg-type"
                value={mForm.type}
                onChange={(e) => setMForm({ ...mForm, type: e.target.value as MeetingType })}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                {(Object.keys(MEETING_TYPE_LABELS) as MeetingType[]).map((k) => (
                  <option key={k} value={k}>
                    {MEETING_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="mtg-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                id="mtg-date"
                type="date"
                value={mForm.date}
                onChange={(e) => setMForm({ ...mForm, date: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="mtg-time" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Start time ({store.settings.timezone})
              </label>
              <input
                id="mtg-time"
                type="time"
                value={mForm.startTime}
                onChange={(e) => setMForm({ ...mForm, startTime: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
            <div>
              <label htmlFor="mtg-dur" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Duration (minutes)
              </label>
              <input
                id="mtg-dur"
                type="number"
                min="15"
                step="15"
                value={mForm.durationMinutes}
                onChange={(e) => setMForm({ ...mForm, durationMinutes: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="mtg-agenda" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Agenda items (one per line)
            </label>
            <textarea
              id="mtg-agenda"
              rows={3}
              value={mForm.agendaText}
              onChange={(e) => setMForm({ ...mForm, agendaText: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setMeetingModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Schedule
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Decision Modal */}
      <Modal open={decisionModalOpen} onClose={() => setDecisionModalOpen(false)} title="Record Governance Decision" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!dForm.title.trim() || !dForm.summary.trim()) return;
            onAddDecision({
              title: dForm.title.trim(),
              category: dForm.category,
              summary: dForm.summary.trim(),
              rationale: dForm.rationale.trim() || 'Recorded by founding leadership.',
              approvedByIds: [currentUser.id],
              decisionDate: '2026-12-20',
              effectiveDate: dForm.effectiveDate,
            });
            setDecisionModalOpen(false);
            setDForm({ title: '', category: 'governance', summary: '', rationale: '', effectiveDate: '2027-01-01' });
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="dec-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Decision title
            </label>
            <input
              id="dec-title"
              type="text"
              required
              value={dForm.title}
              onChange={(e) => setDForm({ ...dForm, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="dec-cat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                id="dec-cat"
                value={dForm.category}
                onChange={(e) => setDForm({ ...dForm, category: e.target.value as CompanyDecision['category'] })}
                className="w-full px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              >
                <option value="governance">Governance</option>
                <option value="financial">Financial</option>
                <option value="compensation">Compensation</option>
                <option value="operations">Operations</option>
                <option value="product">Product</option>
              </select>
            </div>
            <div>
              <label htmlFor="dec-eff" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Effective date
              </label>
              <input
                id="dec-eff"
                type="date"
                value={dForm.effectiveDate}
                onChange={(e) => setDForm({ ...dForm, effectiveDate: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="dec-sum" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Decision summary
            </label>
            <textarea
              id="dec-sum"
              rows={3}
              required
              value={dForm.summary}
              onChange={(e) => setDForm({ ...dForm, summary: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div>
            <label htmlFor="dec-rat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Rationale
            </label>
            <input
              id="dec-rat"
              type="text"
              value={dForm.rationale}
              onChange={(e) => setDForm({ ...dForm, rationale: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setDecisionModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Record Decision
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
