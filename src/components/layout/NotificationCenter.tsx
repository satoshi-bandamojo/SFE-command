import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { NavSection, NotificationItem } from '../../types/sfe';
import { Modal } from '../shared/Modal';
import { formatShortDate } from '../../utils/calculations';

interface NotificationCenterProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  currentUserId: string;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate: (section: NavSection) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  open,
  onClose,
  notifications,
  currentUserId,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}) => {
  const visible = notifications
    .filter((n) => n.recipientId === 'all' || n.recipientId === currentUserId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const unreadCount = visible.filter((n) => !n.readBy.includes(currentUserId)).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Notification Center"
      subtitle={`${unreadCount} unread · ${visible.length} total`}
      drawer
      size="md"
    >
      <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Critical deadlines, reviews &amp; governance alerts
        </span>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="py-12 text-center">
          <Bell className="h-6 w-6 mx-auto text-slate-400 mb-2" />
          <p className="text-sm text-slate-600 dark:text-slate-400">No notifications yet.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {visible.map((n) => {
            const isUnread = !n.readBy.includes(currentUserId);
            return (
              <div
                key={n.id}
                className={`py-4 transition-colors ${isUnread ? 'opacity-100' : 'opacity-70'}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {n.isCritical ? 'Priority' : 'Reminder'} · {formatShortDate(n.createdAt)}
                      {isUnread ? ' · Unread' : ''}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {n.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {n.message}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      onMarkRead(n.id);
                      onNavigate(n.linkSection);
                      onClose();
                    }}
                    className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Open module
                  </button>
                  {isUnread && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Dismiss
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
};
