import React, { useState } from 'react';
import {
  Activity,
  Award,
  Bell,
  Building2,
  Calendar,
  ClipboardList,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Settings,
  Sun,
  Target,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { NavSection, Profile, Role } from '../../types/sfe';
import { Avatar } from '../shared/Avatar';

export const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'work-orders', label: 'Work Orders', icon: ClipboardList },
  { id: 'departments', label: 'Departments', icon: Building2 },
  { id: 'performance', label: 'Performance', icon: Award },
  { id: 'reports', label: 'Reports', icon: Activity },
  { id: 'meetings', label: 'Meetings', icon: Users },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'finance', label: 'Finance', icon: Wallet },
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'objectives', label: 'Objectives', icon: Target },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  currentUser: Profile;
  currentRole?: Role;
  profiles: Profile[];
  onSwitchUser: (profileId: string) => void;
  onLogout: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onSelectSection,
  currentUser,
  currentRole,
  profiles,
  onSwitchUser,
  onLogout,
  theme,
  onToggleTheme,
  unreadNotifications,
  onOpenNotifications,
  primaryActionLabel,
  onPrimaryAction,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((i) => i.id === activeSection);

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand mark */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectSection('overview');
            if (isMobile) setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <div className="h-7 w-7 rounded bg-sky-600/15 dark:bg-sky-500/20 border border-sky-600/35 dark:border-sky-400/35 flex items-center justify-center">
            <span className="font-display font-bold text-xs text-sky-700 dark:text-sky-300">SF</span>
          </div>
          <span className="font-display font-semibold text-sm tracking-tight text-slate-900 dark:text-slate-100">
            SFE Command
          </span>
        </button>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation items */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                onSelectSection(item.id);
                if (isMobile) setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-sky-600/10 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60 font-medium'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Current user + role switcher */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800/90 space-y-2.5 shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <Avatar src={currentUser.avatarUrl} name={currentUser.fullName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {currentUser.fullName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {currentRole?.title ?? currentUser.jobTitle}
            </p>
          </div>
        </div>

        <label className="block px-2">
          <span className="sr-only">Switch demonstration role</span>
          <select
            aria-label="Switch active role"
            value={currentUser.id}
            onChange={(e) => onSwitchUser(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0A0F18] text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                View as: {p.shortName}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center justify-between px-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Demo data</span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
          >
            <LogOut className="h-3 w-3" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0A0F18] text-slate-900 dark:text-slate-100">
      {/* Desktop persistent left sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:left-0 bg-white dark:bg-[#0E1420] border-r border-slate-200 dark:border-slate-800/90 z-30">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="fixed inset-y-0 left-0 w-64 bg-white dark:bg-[#0E1420] border-r border-slate-200 dark:border-slate-800">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60">
        {/* Clean single-row top header */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#0A0F18]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800/90 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                Space Float Engine
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentNav?.label ?? 'Overview'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label={`Open notifications (${unreadNotifications} unread)`}
              className="relative p-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-sm bg-sky-600 text-white text-[10px] font-mono tabular-nums font-semibold flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </button>

            {primaryActionLabel && onPrimaryAction && (
              <button
                type="button"
                onClick={onPrimaryAction}
                className="ml-1 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-sky-600 hover:bg-sky-700 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{primaryActionLabel}</span>
                <span className="sm:hidden">New</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
