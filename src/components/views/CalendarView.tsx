import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { AvailabilityBlock, Profile, SFEDataStore } from '../../types/sfe';
import { formatShortDate } from '../../utils/calculations';
import { Modal } from '../shared/Modal';

interface CalendarEventItem {
  id: string;
  date: string;
  title: string;
  kind: 'meeting' | 'deadline' | 'milestone' | 'objective';
  meta: string;
}

interface CalendarViewProps {
  store: SFEDataStore;
  currentUser: Profile;
  onAddAvailability: (block: Omit<AvailabilityBlock, 'id'>) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const CalendarView: React.FC<CalendarViewProps> = ({
  store,
  currentUser,
  onAddAvailability,
}) => {
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'agenda'>('month');
  const [cursorYear, setCursorYear] = useState(2026);
  const [cursorMonth, setCursorMonth] = useState(11); // December (0-indexed)
  const [availModalOpen, setAvailModalOpen] = useState(false);
  const [availForm, setAvailForm] = useState({
    date: '2026-12-23',
    label: '',
    type: 'focus' as AvailabilityBlock['type'],
  });

  const events = useMemo<CalendarEventItem[]>(() => {
    const items: CalendarEventItem[] = [];
    for (const m of store.meetings) {
      items.push({
        id: `mtg-${m.id}`,
        date: m.date,
        title: m.title,
        kind: 'meeting',
        meta: `${m.startTime} ${m.timezone}`,
      });
    }
    for (const w of store.workOrders) {
      if (w.status !== 'completed' && w.status !== 'cancelled') {
        items.push({
          id: `wo-${w.id}`,
          date: w.dueDate,
          title: `${w.code}: ${w.title}`,
          kind: 'deadline',
          meta: 'Work order deadline',
        });
      }
    }
    for (const ms of store.objectiveMilestones) {
      items.push({
        id: `ms-${ms.id}`,
        date: ms.targetDate,
        title: ms.title,
        kind: 'milestone',
        meta: 'Objective milestone',
      });
    }
    for (const o of store.objectives) {
      items.push({
        id: `obj-${o.id}`,
        date: o.targetDate,
        title: o.title,
        kind: 'objective',
        meta: `${o.horizon} objective`,
      });
    }
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [store.meetings, store.workOrders, store.objectiveMilestones, store.objectives]);

  const monthLabel = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(cursorYear, cursorMonth, 1)));

  const daysInMonth = new Date(Date.UTC(cursorYear, cursorMonth + 1, 0)).getUTCDate();
  const firstDayOffset = (new Date(Date.UTC(cursorYear, cursorMonth, 1)).getUTCDay() + 6) % 7;

  const calendarCells = useMemo(() => {
    const cells: Array<{ dateStr: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDayOffset; i += 1) cells.push({ dateStr: null, day: null });
    for (let d = 1; d <= daysInMonth; d += 1) {
      const m = String(cursorMonth + 1).padStart(2, '0');
      const dayStr = String(d).padStart(2, '0');
      cells.push({ dateStr: `${cursorYear}-${m}-${dayStr}`, day: d });
    }
    return cells;
  }, [cursorYear, cursorMonth, daysInMonth, firstDayOffset]);

  const weekDates = useMemo(() => {
    // Week of 20 Dec 2026 (Mon 14 -> Sun 20 or next week Mon 21 -> Sun 27)
    const start = new Date(Date.UTC(2026, 11, 20));
    const list: string[] = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(start);
      d.setUTCDate(start.getUTCDate() + i);
      list.push(d.toISOString().slice(0, 10));
    }
    return list;
  }, []);

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(cursorYear, cursorMonth + delta, 1));
    setCursorYear(d.getUTCFullYear());
    setCursorMonth(d.getUTCMonth());
  };

  const kindColor = (kind: CalendarEventItem['kind']) => {
    if (kind === 'meeting') return 'text-sky-700 dark:text-sky-400';
    if (kind === 'deadline') return 'text-amber-700 dark:text-amber-400';
    if (kind === 'milestone') return 'text-emerald-700 dark:text-emerald-400';
    return 'text-slate-700 dark:text-slate-300';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Company Calendar &amp; Availability
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Unified schedule of deadlines, meetings, milestones, and reporting dates ({store.settings.timezone}).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAvailModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          Set Personal Availability
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 w-fit">
          {([
            { id: 'month', label: 'Month' },
            { id: 'week', label: 'Week' },
            { id: 'agenda', label: 'Agenda' },
          ] as const).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === mode.id
                  ? 'bg-white dark:bg-[#0F1623] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        {viewMode === 'month' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="p-2 rounded-md border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold min-w-[140px] text-center">{monthLabel}</span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="p-2 rounded-md border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-2.5 px-2 text-center">
                {wd}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px bg-slate-200 dark:bg-slate-800/80">
            {calendarCells.map((cell, idx) => {
              const dayEvents = cell.dateStr ? events.filter((e) => e.date === cell.dateStr) : [];
              const dayAvail = cell.dateStr
                ? store.availabilityBlocks.filter((a) => a.date === cell.dateStr)
                : [];
              return (
                <div
                  key={idx}
                  className="min-h-[96px] bg-white dark:bg-[#0F1623] p-2 text-xs"
                >
                  {cell.day && (
                    <>
                      <p className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        {cell.day}
                      </p>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <p
                            key={ev.id}
                            className={`text-[10px] leading-snug line-clamp-1 font-medium ${kindColor(ev.kind)}`}
                            title={`${ev.title} (${ev.meta})`}
                          >
                            {ev.title}
                          </p>
                        ))}
                        {dayEvents.length > 2 && (
                          <p className="text-[10px] text-slate-400">+{dayEvents.length - 2} more</p>
                        )}
                        {dayAvail.map((a) => (
                          <p
                            key={a.id}
                            className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1 italic"
                          >
                            {store.profiles.find((p) => p.id === a.profileId)?.shortName}: {a.label}
                          </p>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((dateStr) => {
            const dayEvents = events.filter((e) => e.date === dateStr);
            const dayAvail = store.availabilityBlocks.filter((a) => a.date === dateStr);
            return (
              <div
                key={dateStr}
                className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-3 min-h-[180px] space-y-2"
              >
                <p className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-200 dark:border-slate-800">
                  {formatShortDate(dateStr)}
                </p>
                {dayEvents.length === 0 && dayAvail.length === 0 ? (
                  <p className="text-[11px] text-slate-400">No items scheduled</p>
                ) : (
                  <div className="space-y-2">
                    {dayEvents.map((ev) => (
                      <div key={ev.id} className="text-[11px]">
                        <p className={`font-medium ${kindColor(ev.kind)}`}>{ev.title}</p>
                        <p className="text-slate-500 dark:text-slate-400">{ev.meta}</p>
                      </div>
                    ))}
                    {dayAvail.map((a) => (
                      <div key={a.id} className="text-[11px] italic text-slate-500 dark:text-slate-400">
                        {store.profiles.find((p) => p.id === a.profileId)?.shortName}: {a.label}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Agenda View */}
      {viewMode === 'agenda' && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] divide-y divide-slate-200 dark:divide-slate-800/80">
          {events.map((ev) => (
            <div key={ev.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <p className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {formatShortDate(ev.date)} · {ev.meta}
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                  {ev.title}
                </p>
              </div>
              <span className={`font-medium capitalize shrink-0 ${kindColor(ev.kind)}`}>
                {ev.kind}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Personal Availability List */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0F1623] p-5">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
          Personal Availability Notes (Separate from Company Schedule)
        </h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800/80 text-xs">
          {store.availabilityBlocks.map((b) => (
            <div key={b.id} className="py-2.5 flex items-center justify-between gap-4">
              <div>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {store.profiles.find((p) => p.id === b.profileId)?.fullName}
                </span>
                <span className="text-slate-500 dark:text-slate-400"> · {b.label}</span>
              </div>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                {formatShortDate(b.date)} · {b.type.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      </section>

      <Modal open={availModalOpen} onClose={() => setAvailModalOpen(false)} title="Set Personal Availability" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!availForm.label.trim()) return;
            onAddAvailability({
              profileId: currentUser.id,
              date: availForm.date,
              label: availForm.label.trim(),
              type: availForm.type,
            });
            setAvailForm({ date: '2026-12-23', label: '', type: 'focus' });
            setAvailModalOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="av-date" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Date
            </label>
            <input
              id="av-date"
              type="date"
              value={availForm.date}
              onChange={(e) => setAvailForm({ ...availForm, date: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div>
            <label htmlFor="av-type" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Availability type
            </label>
            <select
              id="av-type"
              value={availForm.type}
              onChange={(e) => setAvailForm({ ...availForm, type: e.target.value as AvailabilityBlock['type'] })}
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            >
              <option value="available">Available</option>
              <option value="focus">Deep Focus</option>
              <option value="client_visit">Client Visit</option>
              <option value="unavailable">Unavailable / Out of office</option>
            </select>
          </div>
          <div>
            <label htmlFor="av-label" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Note
            </label>
            <input
              id="av-label"
              type="text"
              required
              value={availForm.label}
              onChange={(e) => setAvailForm({ ...availForm, label: e.target.value })}
              placeholder="e.g. Client workshop in Lilongwe"
              className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0A0F18]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setAvailModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white cursor-pointer">
              Save Availability
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
