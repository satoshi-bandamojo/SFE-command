/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import { NavSection } from './types/sfe';
import { dataService } from './services/dataService';
import { useSFEStore } from './hooks/useSFEStore';
import { useSupabaseAuth } from './hooks/useSupabaseAuth';
import { LoginView } from './components/auth/LoginView';
import { AppShell } from './components/layout/AppShell';
import { NotificationCenter } from './components/layout/NotificationCenter';
import { OverviewView } from './components/views/OverviewView';
import { ProjectsView } from './components/views/ProjectsView';
import { WorkOrdersView } from './components/views/WorkOrdersView';
import { DepartmentsView } from './components/views/DepartmentsView';
import { PerformanceView } from './components/views/PerformanceView';
import { ReportsView } from './components/views/ReportsView';
import { MeetingsView } from './components/views/MeetingsView';
import { CalendarView } from './components/views/CalendarView';
import { FinanceView } from './components/views/FinanceView';
import { DocumentsView } from './components/views/DocumentsView';
import { ObjectivesView } from './components/views/ObjectivesView';
import { SettingsView } from './components/views/SettingsView';

const OPERATING_REFERENCE_DATE = '2026-12-20';

export default function App() {
  const auth = useSupabaseAuth();
  const {
    store,
    currentUser,
    currentRole,
    unreadCount,
    loading: storeLoading,
    error: storeError,
    actions,
  } = useSFEStore(auth.profile, auth.role);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const initial = dataService.getTheme();
    if (initial === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    return initial;
  });

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [notifOpen, setNotifOpen] = useState(false);
  const [openWorkOrderId, setOpenWorkOrderId] = useState<string | null>(null);
  const [createWoTrigger, setCreateWoTrigger] = useState<{ open: boolean; projectId?: string }>({
    open: false,
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      dataService.setTheme(next);
      return next;
    });
  }, []);

  if (auth.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0A0F18]">
        <p className="text-sm text-slate-500 dark:text-slate-400">Checking secure workspace access...</p>
      </div>
    );
  }

  if (!auth.session || !currentUser) {
    return (
      <LoginView
        theme={theme}
        authError={auth.error}
        onToggleTheme={toggleTheme}
        onSendMagicLink={auth.signInWithEmail}
      />
    );
  }

  if (storeLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0A0F18]">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Loading secure workspace data...
        </p>
      </div>
    );
  }

  const handleOpenWorkOrder = (workOrderId: string) => {
    setOpenWorkOrderId(workOrderId);
    setActiveSection('work-orders');
  };

  const handleCreateWoForProject = (projectId: string) => {
    setCreateWoTrigger({ open: true, projectId });
    setActiveSection('work-orders');
  };

  const headerPrimaryAction = () => {
    if (activeSection === 'overview') {
      return {
        label: 'New Work Order',
        onClick: () => {
          setCreateWoTrigger({ open: true });
          setActiveSection('work-orders');
        },
      };
    }
    return undefined;
  };

  const primaryAction = headerPrimaryAction();

  return (
    <>
      <AppShell
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        currentUser={currentUser}
        currentRole={currentRole}
        onLogout={auth.signOut}
        theme={theme}
        onToggleTheme={toggleTheme}
        unreadNotifications={unreadCount}
        onOpenNotifications={() => setNotifOpen(true)}
        primaryActionLabel={primaryAction?.label}
        onPrimaryAction={primaryAction?.onClick}
      >
        {storeError && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            {storeError}
          </div>
        )}
        {activeSection === 'overview' && (
          <OverviewView
            store={store}
            referenceDate={OPERATING_REFERENCE_DATE}
            onNavigate={setActiveSection}
            onChangeTargetBasis={actions.changeTargetBasis}
            onOpenWorkOrder={handleOpenWorkOrder}
          />
        )}

        {activeSection === 'projects' && (
          <ProjectsView
            store={store}
            currentUser={currentUser}
            onAddProject={actions.addProject}
            onOpenWorkOrder={handleOpenWorkOrder}
            onCreateWorkOrderForProject={handleCreateWoForProject}
          />
        )}

        {activeSection === 'work-orders' && (
          <WorkOrdersView
            store={store}
            currentUser={currentUser}
            currentRole={currentRole}
            referenceDate={OPERATING_REFERENCE_DATE}
            initialOpenWorkOrderId={openWorkOrderId}
            onClearInitialOpen={() => setOpenWorkOrderId(null)}
            initialCreateOpen={createWoTrigger.open}
            initialProjectId={createWoTrigger.projectId}
            onClearInitialCreate={() => setCreateWoTrigger({ open: false })}
            onAddWorkOrder={actions.addWorkOrder}
            onUpdateWorkOrder={actions.updateWorkOrder}
            onAddComment={actions.addWorkOrderComment}
            onSubmitEvidence={actions.submitEvidence}
            onDeleteWorkOrder={actions.deleteWorkOrder}
          />
        )}

        {activeSection === 'departments' && (
          <DepartmentsView
            store={store}
            currentRole={currentRole}
            referenceDate={OPERATING_REFERENCE_DATE}
            onAddDepartment={actions.addDepartment}
            onAddMember={actions.addMember}
          />
        )}

        {activeSection === 'performance' && (
          <PerformanceView
            store={store}
            currentUser={currentUser}
            onAddReview={actions.addPerformanceReview}
            onChallengeReview={actions.challengeReview}
            onAcknowledgeReview={actions.acknowledgeReview}
          />
        )}

        {activeSection === 'reports' && (
          <ReportsView
            store={store}
            currentUser={currentUser}
            onAddActivity={actions.addActivity}
          />
        )}

        {activeSection === 'meetings' && (
          <MeetingsView
            store={store}
            currentUser={currentUser}
            onAddMeeting={actions.addMeeting}
            onToggleActionStatus={actions.toggleMeetingActionStatus}
            onAddDecision={actions.addDecision}
          />
        )}

        {activeSection === 'calendar' && (
          <CalendarView
            store={store}
            currentUser={currentUser}
            onAddAvailability={actions.addAvailability}
          />
        )}

        {activeSection === 'finance' && (
          <FinanceView
            store={store}
            currentRole={currentRole}
            onAddPayment={actions.addPayment}
            onAddExpense={actions.addExpense}
            onAddInvoice={actions.addInvoice}
          />
        )}

        {activeSection === 'documents' && (
          <DocumentsView
            store={store}
            currentUser={currentUser}
            onAddDocument={actions.addDocument}
          />
        )}

        {activeSection === 'objectives' && (
          <ObjectivesView
            store={store}
            currentUser={currentUser}
            onAddObjective={actions.addObjective}
            onUpdateObjectiveProgress={actions.updateObjectiveProgress}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            store={store}
            theme={theme}
            onToggleTheme={toggleTheme}
            onUpdateSettings={actions.updateSettings}
            onResetDemoData={actions.resetDemoData}
          />
        )}
      </AppShell>

      <NotificationCenter
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={store.notifications}
        currentUserId={currentUser.id}
        onMarkRead={actions.markNotificationRead}
        onMarkAllRead={actions.markAllNotificationsRead}
        onNavigate={setActiveSection}
      />
    </>
  );
}
