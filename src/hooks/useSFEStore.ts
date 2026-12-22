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
  Role,
  SFEDataStore,
  TargetMeasurementBasis,
  WorkOrder,
} from '../types/sfe';
import { createSeedData } from '../services/seedData';
import {
  addNotification,
  addWorkOrderComment as addWorkOrderCommentInSupabase,
  createActivity,
  createInvoice,
  createExpense,
  createMeeting,
  createPayment,
  createProject,
  createWorkOrder as createWorkOrderInSupabase,
  deleteWorkOrder as deleteWorkOrderInSupabase,
  loadSupabaseStore,
  markNotificationsRead,
  submitWorkOrderEvidence,
  toggleMeetingActionStatus as toggleMeetingActionStatusInSupabase,
  updateWorkOrder as updateWorkOrderInSupabase,
} from '../services/supabaseRepository';
import { generateId } from '../utils/labels';

type NotificationKind = SFEDataStore['notifications'][number]['kind'];

export function useSFEStore(
  authenticatedProfile: Profile | null,
  authenticatedRole: Role | undefined
) {
  const [store, setStore] = useState<SFEDataStore>(() => createSeedData());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!authenticatedProfile) {
      setStore(createSeedData());
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError(null);
    void loadSupabaseStore()
      .then((loaded) => {
        if (active) setStore(loaded);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Unable to load Supabase workspace data.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authenticatedProfile?.id]);

  const currentUser = authenticatedProfile;
  const currentRole = authenticatedRole;

  const unreadCount = useMemo(() => {
    if (!currentUser) return 0;
    return store.notifications.filter(
      (notification) =>
        (notification.recipientId === 'all' || notification.recipientId === currentUser.id) &&
        !notification.readBy.includes(currentUser.id)
    ).length;
  }, [store.notifications, currentUser]);

  const mutateStore = useCallback((updater: (previous: SFEDataStore) => SFEDataStore) => {
    setStore((previous) => updater(previous));
  }, []);

  const runMutation = useCallback(
    async (mutation: () => Promise<void>): Promise<void> => {
      setError(null);
      try {
        await mutation();
      } catch (mutationError: unknown) {
        setError(
          mutationError instanceof Error
            ? mutationError.message
            : 'Unable to update Supabase workspace data.'
        );
      }
    },
    []
  );

  const pushNotification = useCallback(
    async (
      recipientId: string,
      kind: NotificationKind,
      title: string,
      message: string,
      linkSection: NavSection,
      isCritical = false
    ) => {
      await runMutation(async () => {
        const notification = await addNotification(
          recipientId,
          kind,
          title,
          message,
          linkSection,
          isCritical
        );
        mutateStore((previous) => ({
          ...previous,
          notifications: [
            {
              id: notification.id,
              recipientId,
              kind,
              title,
              message,
              isCritical,
              readBy: [],
              linkSection,
              createdAt: notification.created_at,
            },
            ...previous.notifications,
          ],
        }));
      });
    },
    [mutateStore, runMutation]
  );

  const resetDemoData = useCallback(() => {
    void runMutation(async () => {
      const loaded = await loadSupabaseStore();
      setStore(loaded);
    });
  }, [runMutation]);

  const changeTargetBasis = useCallback(
    (basis: TargetMeasurementBasis) => {
      mutateStore((previous) => ({
        ...previous,
        settings: { ...previous.settings, targetMeasurementBasis: basis },
      }));
    },
    [mutateStore]
  );

  const addProject = useCallback(
    async (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
      await runMutation(async () => {
        const created = await createProject(project);
        mutateStore((previous) => ({
          ...previous,
          projects: [created, ...previous.projects],
        }));
      });
    },
    [mutateStore, runMutation]
  );

  const addWorkOrder = useCallback(
    async (
      workOrder: Omit<
        WorkOrder,
        'id' | 'code' | 'createdAt' | 'updatedAt' | 'comments' | 'attachments'
      >
    ) => {
      if (!currentUser) return;
      await runMutation(async () => {
        const created = await createWorkOrderInSupabase(workOrder);
        mutateStore((previous) => ({
          ...previous,
          workOrders: [created, ...previous.workOrders],
        }));
        await pushNotification(
          created.assigneeId,
          'assignment',
          `New assignment: ${created.code}`,
          `${currentUser.shortName} assigned "${created.title}" due ${created.dueDate}.`,
          'work-orders',
          true
        );
      });
    },
    [currentUser, mutateStore, pushNotification, runMutation]
  );

  const updateWorkOrder = useCallback(
    async (id: string, patch: Partial<WorkOrder>) => {
      await runMutation(async () => {
        const updated = await updateWorkOrderInSupabase(id, patch);
        mutateStore((previous) => ({
          ...previous,
          workOrders: previous.workOrders.map((workOrder) =>
            workOrder.id === id
              ? { ...workOrder, ...patch, updatedAt: updated.updated_at }
              : workOrder
          ),
        }));
        if (!currentUser) return;
        const target = store.workOrders.find((workOrder) => workOrder.id === id);
        if (target && patch.approvalStatus === 'approved') {
          await pushNotification(
            target.assigneeId,
            'approved',
            `Approved: ${target.code}`,
            `${currentUser.shortName} approved deliverable "${target.title}".`,
            'work-orders',
            false
          );
        } else if (target && patch.approvalStatus === 'revision_required') {
          await pushNotification(
            target.assigneeId,
            'revision',
            `Revision requested: ${target.code}`,
            `${currentUser.shortName} requested revisions on "${target.title}".`,
            'work-orders',
            true
          );
        }
      });
    },
    [currentUser, mutateStore, pushNotification, runMutation, store.workOrders]
  );

  const addWorkOrderComment = useCallback(
    async (
      workOrderId: string,
      body: string,
      kind: 'comment' | 'revision_request' | 'approval' | 'status_change'
    ) => {
      if (!currentUser) return;
      await runMutation(async () => {
        await addWorkOrderCommentInSupabase(workOrderId, currentUser.id, body, kind);
        mutateStore((previous) => ({
          ...previous,
          workOrders: previous.workOrders.map((workOrder) =>
            workOrder.id === workOrderId
              ? {
                  ...workOrder,
                  updatedAt: new Date().toISOString(),
                  comments: [
                    ...workOrder.comments,
                    {
                      id: generateId('c'),
                      authorId: currentUser.id,
                      body,
                      kind,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : workOrder
          ),
        }));
      });
    },
    [currentUser, mutateStore, runMutation]
  );

  const submitEvidence = useCallback(
    async (workOrderId: string, evidence: string, actualHours: number, note: string) => {
      if (!currentUser) return;
      const target = store.workOrders.find((workOrder) => workOrder.id === workOrderId);
      await runMutation(async () => {
        await submitWorkOrderEvidence(
          workOrderId,
          evidence,
          actualHours,
          note,
          currentUser.id,
          target?.completionEvidence.length ?? 0
        );
        mutateStore((previous) => ({
          ...previous,
          workOrders: previous.workOrders.map((workOrder) =>
            workOrder.id === workOrderId
              ? {
                  ...workOrder,
                  status: 'under_review',
                  approvalStatus: 'pending',
                  actualHours,
                  completionEvidence: [...workOrder.completionEvidence, evidence],
                  updatedAt: new Date().toISOString(),
                  comments: [
                    ...workOrder.comments,
                    {
                      id: generateId('c'),
                      authorId: currentUser.id,
                      body: note,
                      kind: 'status_change',
                      createdAt: new Date().toISOString(),
                    },
                  ],
                }
              : workOrder
          ),
        }));
        if (target) {
          await pushNotification(
            target.reviewerId,
            'review_needed',
            `Review requested: ${target.code}`,
            `${currentUser.shortName} submitted evidence for "${target.title}".`,
            'work-orders',
            true
          );
        }
      });
    },
    [currentUser, mutateStore, pushNotification, runMutation, store.workOrders]
  );

  const deleteWorkOrder = useCallback(
    async (id: string) => {
      await runMutation(async () => {
        await deleteWorkOrderInSupabase(id);
        mutateStore((previous) => ({
          ...previous,
          workOrders: previous.workOrders.filter((workOrder) => workOrder.id !== id),
        }));
      });
    },
    [mutateStore, runMutation]
  );

  const addDepartment = useCallback(
    (department: Omit<Department, 'id' | 'createdAt'>) => {
      mutateStore((previous) => ({
        ...previous,
        departments: [
          ...previous.departments,
          {
            ...department,
            id: generateId('dept'),
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    [mutateStore]
  );

  const addMember = useCallback(
    (member: Omit<Profile, 'id' | 'createdAt'>) => {
      mutateStore((previous) => ({
        ...previous,
        profiles: [
          ...previous.profiles,
          { ...member, id: generateId('prof'), createdAt: new Date().toISOString() },
        ],
      }));
    },
    [mutateStore]
  );

  const addPerformanceReview = useCallback(
    (review: Omit<PerformanceReview, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      mutateStore((previous) => ({
        ...previous,
        performanceReviews: [
          { ...review, id: generateId('pr'), createdAt: now, updatedAt: now },
          ...previous.performanceReviews,
        ],
      }));
    },
    [mutateStore]
  );

  const challengeReview = useCallback(
    (reviewId: string, note: string) => {
      mutateStore((previous) => ({
        ...previous,
        performanceReviews: previous.performanceReviews.map((review) =>
          review.id === reviewId
            ? {
                ...review,
                status: 'challenged',
                challengeNote: note,
                updatedAt: new Date().toISOString(),
              }
            : review
        ),
      }));
    },
    [mutateStore]
  );

  const acknowledgeReview = useCallback(
    (reviewId: string) => {
      mutateStore((previous) => ({
        ...previous,
        performanceReviews: previous.performanceReviews.map((review) =>
          review.id === reviewId
            ? {
                ...review,
                status: 'acknowledged',
                updatedAt: new Date().toISOString(),
              }
            : review
        ),
      }));
    },
    [mutateStore]
  );

  const addActivity = useCallback(
    async (entry: Omit<ActivityLog, 'id' | 'createdAt'>) => {
      await runMutation(async () => {
        const created = await createActivity(entry);
        mutateStore((previous) => ({
          ...previous,
          activityLogs: [created, ...previous.activityLogs],
        }));
      });
    },
    [mutateStore, runMutation]
  );

  const addMeeting = useCallback(
    async (meeting: Omit<Meeting, 'id' | 'createdAt'>) => {
      await runMutation(async () => {
        const created = await createMeeting(meeting);
        mutateStore((previous) => ({
          ...previous,
          meetings: [created, ...previous.meetings],
        }));
        await pushNotification(
          'all',
          'meeting',
          `Meeting scheduled: ${created.title}`,
          `${created.date} at ${created.startTime} (${created.timezone}).`,
          'meetings',
          false
        );
      });
    },
    [mutateStore, pushNotification, runMutation]
  );

  const toggleMeetingActionStatus = useCallback(
    async (actionId: string) => {
      await runMutation(async () => {
        const target = store.meetingActions.find((action) => action.id === actionId);
        if (!target) return;
        const nextStatus = target.status === 'done' ? 'open' : 'done';
        await toggleMeetingActionStatusInSupabase(actionId, nextStatus);
        mutateStore((previous) => ({
          ...previous,
          meetingActions: previous.meetingActions.map((action) =>
            action.id === actionId ? { ...action, status: nextStatus } : action
          ),
        }));
      });
    },
    [mutateStore, runMutation, store.meetingActions]
  );

  const addDecision = useCallback(
    (decision: Omit<CompanyDecision, 'id' | 'code'>) => {
      const code = `DEC-${store.settings.operatingYear - 1}-0${store.companyDecisions.length + 1}`;
      mutateStore((previous) => ({
        ...previous,
        companyDecisions: [
          { ...decision, id: generateId('dec'), code },
          ...previous.companyDecisions,
        ],
      }));
    },
    [mutateStore, store.companyDecisions.length, store.settings.operatingYear]
  );

  const addAvailability = useCallback(
    (block: Omit<AvailabilityBlock, 'id'>) => {
      mutateStore((previous) => ({
        ...previous,
        availabilityBlocks: [
          ...previous.availabilityBlocks,
          { ...block, id: generateId('av') },
        ],
      }));
    },
    [mutateStore]
  );

  const addPayment = useCallback(
    async (payment: Omit<Payment, 'id'>) => {
      await runMutation(async () => {
        const created = await createPayment(payment);
        mutateStore((previous) => ({
          ...previous,
          payments: [created, ...previous.payments],
          invoices: previous.invoices.map((invoice) =>
            invoice.id === payment.invoiceId ? { ...invoice, status: 'paid' } : invoice
          ),
        }));
      });
    },
    [mutateStore, runMutation]
  );

  const addExpense = useCallback(
    async (expense: Omit<Expense, 'id'>) => {
      await runMutation(async () => {
        const created = await createExpense(expense);
        mutateStore((previous) => ({
          ...previous,
          expenses: [created, ...previous.expenses],
        }));
      });
    },
    [mutateStore, runMutation]
  );

  const addInvoice = useCallback(
    async (invoice: Omit<Invoice, 'id'>) => {
      await runMutation(async () => {
        const created = await createInvoice(invoice);
        mutateStore((previous) => ({
          ...previous,
          invoices: [created, ...previous.invoices],
        }));
      });
    },
    [mutateStore, runMutation]
  );

  const addDocument = useCallback(
    (document: Omit<DocumentRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      mutateStore((previous) => ({
        ...previous,
        documents: [
          { ...document, id: generateId('doc'), createdAt: now, updatedAt: now },
          ...previous.documents,
        ],
      }));
    },
    [mutateStore]
  );

  const addObjective = useCallback(
    (objective: Omit<Objective, 'id' | 'createdAt'>) => {
      mutateStore((previous) => ({
        ...previous,
        objectives: [
          ...previous.objectives,
          { ...objective, id: generateId('obj'), createdAt: new Date().toISOString() },
        ],
      }));
    },
    [mutateStore]
  );

  const updateObjectiveProgress = useCallback(
    (objectiveId: string, progress: number) => {
      mutateStore((previous) => ({
        ...previous,
        objectives: previous.objectives.map((objective) =>
          objective.id === objectiveId ? { ...objective, progress } : objective
        ),
      }));
    },
    [mutateStore]
  );

  const updateSettings = useCallback(
    (patch: Partial<CompanySettings>) => {
      mutateStore((previous) => ({
        ...previous,
        settings: { ...previous.settings, ...patch },
      }));
    },
    [mutateStore]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      if (!currentUser) return;
      void runMutation(async () => {
        await markNotificationsRead([id], currentUser.id);
        mutateStore((previous) => ({
          ...previous,
          notifications: previous.notifications.map((notification) =>
            notification.id === id && !notification.readBy.includes(currentUser.id)
              ? { ...notification, readBy: [...notification.readBy, currentUser.id] }
              : notification
          ),
        }));
      });
    },
    [currentUser, mutateStore, runMutation]
  );

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    void runMutation(async () => {
      const notificationIds = store.notifications
        .filter(
          (notification) =>
            (notification.recipientId === 'all' || notification.recipientId === currentUser.id) &&
            !notification.readBy.includes(currentUser.id)
        )
        .map((notification) => notification.id);
      await markNotificationsRead(notificationIds, currentUser.id);
      mutateStore((previous) => ({
        ...previous,
        notifications: previous.notifications.map((notification) =>
          (notification.recipientId === 'all' || notification.recipientId === currentUser.id) &&
          !notification.readBy.includes(currentUser.id)
            ? { ...notification, readBy: [...notification.readBy, currentUser.id] }
            : notification
        ),
      }));
    });
  }, [currentUser, mutateStore, runMutation, store.notifications]);

  return {
    store,
    currentUser,
    currentRole,
    unreadCount,
    loading,
    error,
    actions: {
      changeTargetBasis,
      addProject,
      addWorkOrder,
      updateWorkOrder,
      addWorkOrderComment,
      submitEvidence,
      deleteWorkOrder,
      addDepartment,
      addMember,
      addPerformanceReview,
      challengeReview,
      acknowledgeReview,
      addActivity,
      addMeeting,
      toggleMeetingActionStatus,
      addDecision,
      addAvailability,
      addPayment,
      addExpense,
      addInvoice,
      addDocument,
      addObjective,
      updateObjectiveProgress,
      updateSettings,
      markNotificationRead,
      markAllNotificationsRead,
      resetDemoData,
    },
  };
}
