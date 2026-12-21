/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityLog,
  AvailabilityBlock,
  CompanyDecision,
  CompanySettings,
  Department,
  DocumentRecord,
  Expense,
  Invoice,
  Meeting,
  NavSection,
  Objective,
  Payment,
  PerformanceReview,
  Profile,
  Project,
  SFEDataStore,
  TargetMeasurementBasis,
  WorkOrder,
} from './types/sfe';
import { dataService } from './services/dataService';
import { generateId } from './utils/labels';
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
  const [store, setStore] = useState<SFEDataStore>(() => dataService.loadStore());
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const initial = dataService.getTheme();
    if (initial === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    return initial;
  });

  const [sessionProfileId, setSessionProfileId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const initialStore = dataService.loadStore();
      return initialStore.profiles[0]?.id ?? null;
    }
    return dataService.getSessionProfileId();
  });

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [notifOpen, setNotifOpen] = useState(false);
  const [openWorkOrderId, setOpenWorkOrderId] = useState<string | null>(null);
  const [createWoTrigger, setCreateWoTrigger] = useState<{ open: boolean; projectId?: string }>({
    open: false,
  });

  useEffect(() => {
    dataService.saveStore(store);
  }, [store]);

  const currentUser = useMemo(
    () => store.profiles.find((p) => p.id === sessionProfileId) ?? null,
    [store.profiles, sessionProfileId]
  );

  const currentRole = useMemo(
    () => (currentUser ? store.roles.find((r) => r.id === currentUser.roleId) : undefined),
    [store.roles, currentUser]
  );

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return store.notifications.filter(
      (n) =>
        (n.recipientId === 'all' || n.recipientId === currentUser.id) &&
        !n.readBy.includes(currentUser.id)
    ).length;
  }, [store.notifications, currentUser]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      dataService.setTheme(next);
      return next;
    });
  }, []);

  const handleLogin = useCallback((profileId: string) => {
    dataService.setSessionProfileId(profileId);
    setSessionProfileId(profileId);
    setActiveSection('overview');
  }, []);

  const handleLogout = useCallback(() => {
    dataService.setSessionProfileId(null);
    setSessionProfileId(null);
  }, []);

  const mutateStore = useCallback((updater: (prev: SFEDataStore) => SFEDataStore) => {
    setStore((prev) => updater(prev));
  }, []);

  const pushNotification = useCallback(
    (
      recipientId: string,
      kind: SFEDataStore['notifications'][number]['kind'],
      title: string,
      message: string,
      linkSection: NavSection,
      isCritical = false
    ) => {
      mutateStore((prev) => ({
        ...prev,
        notifications: [
          {
            id: generateId('notif'),
            recipientId,
            kind,
            title,
            message,
            isCritical,
            readBy: [],
            linkSection,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
    },
    [mutateStore]
  );

  if (!currentUser) {
    return (
      <LoginView
        profiles={store.profiles}
        roles={store.roles}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogin={handleLogin}
      />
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
        profiles={store.profiles}
        onSwitchUser={(pid) => {
          dataService.setSessionProfileId(pid);
          setSessionProfileId(pid);
        }}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={toggleTheme}
        unreadNotifications={unreadCount}
        onOpenNotifications={() => setNotifOpen(true)}
        primaryActionLabel={primaryAction?.label}
        onPrimaryAction={primaryAction?.onClick}
      >
        {activeSection === 'overview' && (
          <OverviewView
            store={store}
            referenceDate={OPERATING_REFERENCE_DATE}
            onNavigate={setActiveSection}
            onChangeTargetBasis={(basis: TargetMeasurementBasis) =>
              mutateStore((prev) => ({
                ...prev,
                settings: { ...prev.settings, targetMeasurementBasis: basis },
              }))
            }
            onOpenWorkOrder={handleOpenWorkOrder}
          />
        )}

        {activeSection === 'projects' && (
          <ProjectsView
            store={store}
            currentUser={currentUser}
            onAddProject={(proj: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
              const now = new Date().toISOString();
              mutateStore((prev) => ({
                ...prev,
                projects: [
                  { ...proj, id: generateId('proj'), createdAt: now, updatedAt: now },
                  ...prev.projects,
                ],
              }));
            }}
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
            onAddWorkOrder={(wo: Omit<WorkOrder, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'comments' | 'attachments'>) => {
              const now = new Date().toISOString();
              const nextCode = `WO-${101 + store.workOrders.length + 1}`;
              const created: WorkOrder = {
                ...wo,
                id: generateId('wo'),
                code: nextCode,
                attachments: [],
                comments: [],
                createdAt: now,
                updatedAt: now,
              };
              mutateStore((prev) => ({
                ...prev,
                workOrders: [created, ...prev.workOrders],
              }));
              pushNotification(
                created.assigneeId,
                'assignment',
                `New assignment: ${created.code}`,
                `${currentUser.shortName} assigned "${created.title}" due ${created.dueDate}.`,
                'work-orders',
                true
              );
            }}
            onUpdateWorkOrder={(id, patch) => {
              mutateStore((prev) => ({
                ...prev,
                workOrders: prev.workOrders.map((w) =>
                  w.id === id ? { ...w, ...patch, updatedAt: new Date().toISOString() } : w
                ),
              }));
              const target = store.workOrders.find((w) => w.id === id);
              if (target && patch.approvalStatus === 'approved') {
                pushNotification(
                  target.assigneeId,
                  'approved',
                  `Approved: ${target.code}`,
                  `${currentUser.shortName} approved deliverable "${target.title}".`,
                  'work-orders',
                  false
                );
              } else if (target && patch.approvalStatus === 'revision_required') {
                pushNotification(
                  target.assigneeId,
                  'revision',
                  `Revision requested: ${target.code}`,
                  `${currentUser.shortName} requested revisions on "${target.title}".`,
                  'work-orders',
                  true
                );
              }
            }}
            onAddComment={(workOrderId, body, kind) => {
              mutateStore((prev) => ({
                ...prev,
                workOrders: prev.workOrders.map((w) =>
                  w.id === workOrderId
                    ? {
                        ...w,
                        updatedAt: new Date().toISOString(),
                        comments: [
                          ...w.comments,
                          {
                            id: generateId('c'),
                            authorId: currentUser.id,
                            body,
                            kind,
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      }
                    : w
                ),
              }));
            }}
            onSubmitEvidence={(workOrderId, evidence, actualHours, note) => {
              const target = store.workOrders.find((w) => w.id === workOrderId);
              mutateStore((prev) => ({
                ...prev,
                workOrders: prev.workOrders.map((w) =>
                  w.id === workOrderId
                    ? {
                        ...w,
                        status: 'under_review',
                        approvalStatus: 'pending',
                        actualHours,
                        completionEvidence: [...w.completionEvidence, evidence],
                        updatedAt: new Date().toISOString(),
                        comments: [
                          ...w.comments,
                          {
                            id: generateId('c'),
                            authorId: currentUser.id,
                            body: note,
                            kind: 'status_change',
                            createdAt: new Date().toISOString(),
                          },
                        ],
                      }
                    : w
                ),
              }));
              if (target) {
                pushNotification(
                  target.reviewerId,
                  'review_needed',
                  `Review requested: ${target.code}`,
                  `${currentUser.shortName} submitted evidence for "${target.title}".`,
                  'work-orders',
                  true
                );
              }
            }}
            onDeleteWorkOrder={(id) => {
              mutateStore((prev) => ({
                ...prev,
                workOrders: prev.workOrders.filter((w) => w.id !== id),
              }));
            }}
          />
        )}

        {activeSection === 'departments' && (
          <DepartmentsView
            store={store}
            currentRole={currentRole}
            referenceDate={OPERATING_REFERENCE_DATE}
            onAddDepartment={(dept: Omit<Department, 'id' | 'createdAt'>) => {
              mutateStore((prev) => ({
                ...prev,
                departments: [
                  ...prev.departments,
                  { ...dept, id: generateId('dept'), createdAt: new Date().toISOString() },
                ],
              }));
            }}
            onAddMember={(member: Omit<Profile, 'id' | 'createdAt'>) => {
              mutateStore((prev) => ({
                ...prev,
                profiles: [
                  ...prev.profiles,
                  { ...member, id: generateId('prof'), createdAt: new Date().toISOString() },
                ],
              }));
            }}
          />
        )}

        {activeSection === 'performance' && (
          <PerformanceView
            store={store}
            currentUser={currentUser}
            onAddReview={(rev: Omit<PerformanceReview, 'id' | 'createdAt' | 'updatedAt'>) => {
              const now = new Date().toISOString();
              mutateStore((prev) => ({
                ...prev,
                performanceReviews: [
                  { ...rev, id: generateId('pr'), createdAt: now, updatedAt: now },
                  ...prev.performanceReviews,
                ],
              }));
            }}
            onChallengeReview={(reviewId, note) => {
              mutateStore((prev) => ({
                ...prev,
                performanceReviews: prev.performanceReviews.map((r) =>
                  r.id === reviewId
                    ? { ...r, status: 'challenged', challengeNote: note, updatedAt: new Date().toISOString() }
                    : r
                ),
              }));
            }}
            onAcknowledgeReview={(reviewId) => {
              mutateStore((prev) => ({
                ...prev,
                performanceReviews: prev.performanceReviews.map((r) =>
                  r.id === reviewId
                    ? { ...r, status: 'acknowledged', updatedAt: new Date().toISOString() }
                    : r
                ),
              }));
            }}
          />
        )}

        {activeSection === 'reports' && (
          <ReportsView
            store={store}
            currentUser={currentUser}
            onAddActivity={(entry: Omit<ActivityLog, 'id' | 'createdAt'>) => {
              mutateStore((prev) => ({
                ...prev,
                activityLogs: [
                  { ...entry, id: generateId('act'), createdAt: new Date().toISOString() },
                  ...prev.activityLogs,
                ],
              }));
            }}
          />
        )}

        {activeSection === 'meetings' && (
          <MeetingsView
            store={store}
            currentUser={currentUser}
            onAddMeeting={(mtg: Omit<Meeting, 'id' | 'createdAt'>) => {
              const created = { ...mtg, id: generateId('mtg'), createdAt: new Date().toISOString() };
              mutateStore((prev) => ({
                ...prev,
                meetings: [created, ...prev.meetings],
              }));
              pushNotification(
                'all',
                'meeting',
                `Meeting scheduled: ${created.title}`,
                `${created.date} at ${created.startTime} (${created.timezone}).`,
                'meetings',
                false
              );
            }}
            onToggleActionStatus={(actionId) => {
              mutateStore((prev) => ({
                ...prev,
                meetingActions: prev.meetingActions.map((a) =>
                  a.id === actionId
                    ? { ...a, status: a.status === 'done' ? 'open' : 'done' }
                    : a
                ),
              }));
            }}
            onAddDecision={(dec: Omit<CompanyDecision, 'id' | 'code'>) => {
              const code = `DEC-${store.settings.operatingYear - 1}-0${store.companyDecisions.length + 1}`;
              mutateStore((prev) => ({
                ...prev,
                companyDecisions: [
                  { ...dec, id: generateId('dec'), code },
                  ...prev.companyDecisions,
                ],
              }));
            }}
          />
        )}

        {activeSection === 'calendar' && (
          <CalendarView
            store={store}
            currentUser={currentUser}
            onAddAvailability={(block: Omit<AvailabilityBlock, 'id'>) => {
              mutateStore((prev) => ({
                ...prev,
                availabilityBlocks: [
                  ...prev.availabilityBlocks,
                  { ...block, id: generateId('av') },
                ],
              }));
            }}
          />
        )}

        {activeSection === 'finance' && (
          <FinanceView
            store={store}
            currentRole={currentRole}
            onAddPayment={(payment: Omit<Payment, 'id'>) => {
              mutateStore((prev) => ({
                ...prev,
                payments: [{ ...payment, id: generateId('pay') }, ...prev.payments],
                invoices: prev.invoices.map((inv) =>
                  inv.id === payment.invoiceId ? { ...inv, status: 'paid' } : inv
                ),
              }));
            }}
            onAddExpense={(expense: Omit<Expense, 'id'>) => {
              mutateStore((prev) => ({
                ...prev,
                expenses: [{ ...expense, id: generateId('exp') }, ...prev.expenses],
              }));
            }}
            onAddInvoice={(invoice: Omit<Invoice, 'id'>) => {
              mutateStore((prev) => ({
                ...prev,
                invoices: [{ ...invoice, id: generateId('inv') }, ...prev.invoices],
              }));
            }}
          />
        )}

        {activeSection === 'documents' && (
          <DocumentsView
            store={store}
            currentUser={currentUser}
            onAddDocument={(doc: Omit<DocumentRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
              const now = new Date().toISOString();
              mutateStore((prev) => ({
                ...prev,
                documents: [
                  { ...doc, id: generateId('doc'), createdAt: now, updatedAt: now },
                  ...prev.documents,
                ],
              }));
            }}
          />
        )}

        {activeSection === 'objectives' && (
          <ObjectivesView
            store={store}
            currentUser={currentUser}
            onAddObjective={(obj: Omit<Objective, 'id' | 'createdAt'>) => {
              mutateStore((prev) => ({
                ...prev,
                objectives: [
                  ...prev.objectives,
                  { ...obj, id: generateId('obj'), createdAt: new Date().toISOString() },
                ],
              }));
            }}
            onUpdateObjectiveProgress={(objectiveId, progress) => {
              mutateStore((prev) => ({
                ...prev,
                objectives: prev.objectives.map((o) =>
                  o.id === objectiveId ? { ...o, progress } : o
                ),
              }));
            }}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            store={store}
            theme={theme}
            onToggleTheme={toggleTheme}
            onUpdateSettings={(patch: Partial<CompanySettings>) => {
              mutateStore((prev) => ({
                ...prev,
                settings: { ...prev.settings, ...patch },
              }));
            }}
            onResetDemoData={() => {
              const fresh = dataService.resetToDemo();
              setStore(fresh);
            }}
          />
        )}
      </AppShell>

      <NotificationCenter
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={store.notifications}
        currentUserId={currentUser.id}
        onMarkRead={(id) => {
          mutateStore((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.id === id && !n.readBy.includes(currentUser.id)
                ? { ...n, readBy: [...n.readBy, currentUser.id] }
                : n
            ),
          }));
        }}
        onMarkAllRead={() => {
          mutateStore((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) =>
              n.readBy.includes(currentUser.id)
                ? n
                : { ...n, readBy: [...n.readBy, currentUser.id] }
            ),
          }));
        }}
        onNavigate={setActiveSection}
      />
    </>
  );
}
