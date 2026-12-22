import { createHash } from 'node:crypto';
import { Client } from 'pg';
import { createSeedData } from '../../src/services/seedData';

const databaseUrl = process.env.SUPABASE_DB_URL;
if (!databaseUrl) {
  throw new Error('SUPABASE_DB_URL is required.');
}

const client = new Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

function uuidFor(value: string): string {
  if (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  ) {
    return value;
  }
  const hash = createHash('sha256').update(value).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

function quoteIdentifier(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

async function insertRows(tableName: string, rows: Array<Record<string, unknown>>) {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0]);
  const values = rows.flatMap((row) => columns.map((column) => row[column]));
  const placeholders = rows
    .map(
      (_, rowIndex) =>
        `(${columns
          .map((__, columnIndex) => `$${rowIndex * columns.length + columnIndex + 1}`)
          .join(', ')})`
    )
    .join(', ');
  const sql = `insert into ${tableName} (${columns.map(quoteIdentifier).join(', ')}) values ${placeholders}`;
  await client.query(sql, values);
}

async function main() {
  await client.connect();
  const seed = createSeedData();

  const clientId = (legacyId: string) => uuidFor(legacyId);
  const projectId = (legacyId: string) => uuidFor(legacyId);
  const workOrderId = (legacyId: string) => uuidFor(legacyId);
  const objectiveId = (legacyId: string) => uuidFor(legacyId);
  const meetingId = (legacyId: string) => uuidFor(legacyId);
  const contractId = (legacyId: string) => uuidFor(legacyId);
  const invoiceId = (legacyId: string) => uuidFor(legacyId);

  try {
    await client.query('begin');
    await client.query(`
      truncate table
        public.clients,
        public.projects,
        public.work_orders,
        public.activity_logs,
        public.objectives,
        public.meetings,
        public.contracts,
        public.invoices,
        public.payments,
        public.expenses
      cascade
    `);
    await client.query(
      'alter table public.work_orders disable trigger enforce_work_order_permissions'
    );
    await client.query(
      'alter table public.expenses disable trigger enforce_sensitive_expense_permissions'
    );

    await insertRows(
      'public.clients',
      seed.clients.map((clientRow) => ({
        id: clientId(clientRow.id),
        name: clientRow.name,
        sector: clientRow.sector,
        country: clientRow.country,
        contact_name: clientRow.contactName,
        contact_email: clientRow.contactEmail,
        status: clientRow.status,
        estimated_opportunity_usd: clientRow.estimatedOpportunityUsd,
        notes: clientRow.notes,
        created_at: clientRow.createdAt,
      }))
    );

    await insertRows(
      'public.projects',
      seed.projects.map((project) => ({
        id: projectId(project.id),
        code: project.code,
        title: project.title,
        division: project.division,
        client_id: project.clientId ? clientId(project.clientId) : null,
        lead_department_id: project.leadDepartmentId,
        owner_id: project.ownerId,
        status: project.status,
        start_date: project.startDate,
        target_date: project.targetDate,
        summary: project.summary,
        budget_amount: project.budgetAmount,
        budget_currency: project.budgetCurrency,
        recorded_fx_rate_to_usd: project.recordedFxRateToUsd ?? null,
        progress: project.progress,
        is_product_venture: project.isProductVenture,
        created_at: project.createdAt,
        updated_at: project.updatedAt,
      }))
    );

    await insertRows(
      'public.work_orders',
      seed.workOrders.map((workOrder) => ({
        id: workOrderId(workOrder.id),
        code: workOrder.code,
        title: workOrder.title,
        project_id: projectId(workOrder.projectId),
        department_id: workOrder.departmentId,
        assignee_id: workOrder.assigneeId,
        responsibility_owner_id: workOrder.responsibilityOwnerId,
        reviewer_id: workOrder.reviewerId,
        approver_id: workOrder.approverId,
        created_by: workOrder.createdBy,
        description: workOrder.description,
        expected_deliverable: workOrder.expectedDeliverable,
        priority: workOrder.priority,
        complexity: workOrder.complexity,
        estimated_hours: workOrder.estimatedHours,
        actual_hours: workOrder.actualHours,
        start_date: workOrder.startDate,
        due_date: workOrder.dueDate,
        status: workOrder.status,
        approval_status: workOrder.approvalStatus,
        external_blocker: workOrder.externalBlocker,
        created_at: workOrder.createdAt,
        updated_at: workOrder.updatedAt,
      }))
    );

    await insertRows(
      'public.work_order_acceptance_criteria',
      seed.workOrders.flatMap((workOrder) =>
        workOrder.acceptanceCriteria.map((criterion, position) => ({
          work_order_id: workOrderId(workOrder.id),
          position,
          criterion,
        }))
      )
    );

    await insertRows(
      'public.work_order_completion_evidence',
      seed.workOrders.flatMap((workOrder) =>
        workOrder.completionEvidence.map((evidence, position) => ({
          work_order_id: workOrderId(workOrder.id),
          position,
          evidence,
        }))
      )
    );

    const workOrderIdByCode = new Map(
      seed.workOrders.map((workOrder) => [workOrder.code, workOrderId(workOrder.id)])
    );
    await insertRows(
      'public.work_order_dependencies',
      seed.workOrders.flatMap((workOrder) =>
        workOrder.dependencies.map((dependencyCode) => ({
          work_order_id: workOrderId(workOrder.id),
          dependency_work_order_id: workOrderIdByCode.get(dependencyCode),
        }))
      ).filter((row) => Boolean(row.dependency_work_order_id))
    );

    await insertRows(
      'public.work_order_comments',
      seed.workOrders.flatMap((workOrder) =>
        workOrder.comments.map((comment) => ({
          id: uuidFor(comment.id),
          work_order_id: workOrderId(workOrder.id),
          author_id: comment.authorId,
          body: comment.body,
          kind: comment.kind,
          created_at: comment.createdAt,
        }))
      )
    );

    await insertRows(
      'public.work_order_attachments',
      seed.workOrders.flatMap((workOrder) =>
        workOrder.attachments.map((attachment) => ({
          id: uuidFor(attachment.id),
          work_order_id: workOrderId(workOrder.id),
          name: attachment.name,
          url: attachment.url,
          uploaded_by: attachment.uploadedBy,
          created_at: attachment.createdAt,
        }))
      )
    );

    await insertRows(
      'public.work_order_assignments',
      seed.workOrderAssignments.map((assignment) => ({
        id: uuidFor(assignment.id),
        work_order_id: workOrderId(assignment.workOrderId),
        profile_id: assignment.profileId,
        department_id: assignment.departmentId,
        assigned_by: assignment.assignedBy,
        assigned_at: assignment.assignedAt,
      }))
    );

    await insertRows(
      'public.deliverable_submissions',
      seed.deliverableSubmissions.map((submission) => ({
        id: uuidFor(submission.id),
        work_order_id: workOrderId(submission.workOrderId),
        submitted_by: submission.submittedBy,
        summary: submission.summary,
        evidence_links: submission.evidenceLinks,
        actual_hours: submission.actualHours,
        submitted_at: submission.submittedAt,
        review_decision: submission.reviewDecision ?? null,
        reviewed_by: submission.reviewedBy ?? null,
        review_notes: submission.reviewNotes ?? null,
        reviewed_at: submission.reviewedAt ?? null,
      }))
    );

    await insertRows(
      'public.activity_logs',
      seed.activityLogs.map((activity) => ({
        id: uuidFor(activity.id),
        profile_id: activity.profileId,
        department_id: activity.departmentId,
        date: activity.date,
        activity: activity.activity,
        project_id: activity.projectId ? projectId(activity.projectId) : null,
        work_order_id: activity.workOrderId ? workOrderId(activity.workOrderId) : null,
        hours_spent: activity.hoursSpent,
        outcome: activity.outcome,
        evidence: activity.evidence,
        challenges: activity.challenges,
        next_action: activity.nextAction,
        is_deliverable_completed: activity.isDeliverableCompleted,
        created_at: activity.createdAt,
      }))
    );

    await insertRows(
      'public.objectives',
      seed.objectives.map((objective) => ({
        id: objectiveId(objective.id),
        parent_objective_id: objective.parentObjectiveId
          ? objectiveId(objective.parentObjectiveId)
          : null,
        title: objective.title,
        description: objective.description,
        horizon: objective.horizon,
        owner_id: objective.ownerId,
        department_id: objective.departmentId ?? null,
        target_date: objective.targetDate,
        measurement_criteria: objective.measurementCriteria,
        status: objective.status,
        progress: objective.progress,
        created_at: objective.createdAt,
      }))
    );

    await insertRows(
      'public.objective_milestones',
      seed.objectiveMilestones.map((milestone) => ({
        id: uuidFor(milestone.id),
        objective_id: objectiveId(milestone.objectiveId),
        title: milestone.title,
        target_date: milestone.targetDate,
        status: milestone.status,
        progress: milestone.progress,
      }))
    );

    await insertRows(
      'public.objective_linked_work_orders',
      seed.objectives.flatMap((objective) =>
        objective.linkedWorkOrderIds.map((linkedWorkOrderId) => ({
          objective_id: objectiveId(objective.id),
          work_order_id: workOrderId(linkedWorkOrderId),
        }))
      )
    );

    await insertRows(
      'public.meetings',
      seed.meetings.map((meeting) => ({
        id: meetingId(meeting.id),
        title: meeting.title,
        type: meeting.type,
        date: meeting.date,
        start_time: meeting.startTime,
        duration_minutes: meeting.durationMinutes,
        timezone: meeting.timezone,
        project_id: meeting.projectId ? projectId(meeting.projectId) : null,
        objective_id: meeting.objectiveId ? objectiveId(meeting.objectiveId) : null,
        recurring_rule: meeting.recurringRule ?? null,
        status: meeting.status,
        created_by: meeting.createdBy,
        created_at: meeting.createdAt,
      }))
    );

    await insertRows(
      'public.meeting_objectives',
      seed.meetings.flatMap((meeting) =>
        meeting.objectives.map((objective, position) => ({
          meeting_id: meetingId(meeting.id),
          position,
          objective,
        }))
      )
    );

    await insertRows(
      'public.meeting_agenda_items',
      seed.meetings.flatMap((meeting) =>
        meeting.agenda.map((agendaItem, position) => ({
          meeting_id: meetingId(meeting.id),
          position,
          agenda_item: agendaItem,
        }))
      )
    );

    await insertRows(
      'public.meeting_attachment_names',
      seed.meetings.flatMap((meeting) =>
        meeting.attachmentNames.map((attachmentName, position) => ({
          meeting_id: meetingId(meeting.id),
          position,
          attachment_name: attachmentName,
        }))
      )
    );

    await insertRows(
      'public.meeting_participants',
      seed.meetings.flatMap((meeting) =>
        meeting.participants.map((participant) => ({
          meeting_id: meetingId(meeting.id),
          profile_id: participant.profileId,
          attendance: participant.attendance,
        }))
      )
    );

    await insertRows(
      'public.meeting_minutes',
      seed.meetingMinutes.map((minute) => ({
        id: uuidFor(minute.id),
        meeting_id: meetingId(minute.meetingId),
        prepared_by: minute.preparedBy,
        discussion_notes: minute.discussionNotes,
        approved_at: minute.approvedAt ?? null,
        updated_at: minute.updatedAt,
      }))
    );

    await insertRows(
      'public.meeting_minute_decisions',
      seed.meetingMinutes.flatMap((minute) =>
        minute.decisionsMade.map((decision, position) => ({
          meeting_minute_id: uuidFor(minute.id),
          position,
          decision,
        }))
      )
    );

    await insertRows(
      'public.meeting_actions',
      seed.meetingActions.map((action) => ({
        id: uuidFor(action.id),
        meeting_id: meetingId(action.meetingId),
        title: action.title,
        owner_id: action.ownerId,
        due_date: action.dueDate,
        status: action.status,
      }))
    );

    await insertRows(
      'public.contracts',
      seed.contracts.map((contract) => ({
        id: contractId(contract.id),
        code: contract.code,
        client_id: clientId(contract.clientId),
        project_id: projectId(contract.projectId),
        title: contract.title,
        status: contract.status,
        value_amount: contract.valueAmount,
        currency: contract.currency,
        recorded_fx_rate_to_usd: contract.recordedFxRateToUsd ?? null,
        fx_rate_date: contract.fxRateDate ?? null,
        payment_schedule: contract.paymentSchedule,
        is_recurring: contract.isRecurring,
        signed_date: contract.signedDate ?? null,
        created_at: contract.createdAt,
      }))
    );

    await insertRows(
      'public.invoices',
      seed.invoices.map((invoice) => ({
        id: invoiceId(invoice.id),
        number: invoice.number,
        contract_id: contractId(invoice.contractId),
        client_id: clientId(invoice.clientId),
        project_id: projectId(invoice.projectId),
        amount: invoice.amount,
        currency: invoice.currency,
        recorded_fx_rate_to_usd: invoice.recordedFxRateToUsd ?? null,
        fx_rate_date: invoice.fxRateDate ?? null,
        issue_date: invoice.issueDate,
        due_date: invoice.dueDate,
        status: invoice.status,
        description: invoice.description,
      }))
    );

    await insertRows(
      'public.payments',
      seed.payments.map((payment) => ({
        id: uuidFor(payment.id),
        invoice_id: invoiceId(payment.invoiceId),
        client_id: clientId(payment.clientId),
        project_id: projectId(payment.projectId),
        amount: payment.amount,
        currency: payment.currency,
        recorded_fx_rate_to_usd: payment.recordedFxRateToUsd ?? null,
        fx_rate_date: payment.fxRateDate ?? null,
        received_date: payment.receivedDate,
        method: payment.method,
        reference: payment.reference,
      }))
    );

    await insertRows(
      'public.expenses',
      seed.expenses.map((expense) => ({
        id: uuidFor(expense.id),
        title: expense.title,
        category: expense.category,
        department_id: expense.departmentId,
        project_id: expense.projectId ? projectId(expense.projectId) : null,
        amount: expense.amount,
        currency: expense.currency,
        recorded_fx_rate_to_usd: expense.recordedFxRateToUsd ?? null,
        fx_rate_date: expense.fxRateDate ?? null,
        incurred_date: expense.incurredDate,
        vendor: expense.vendor,
        is_sensitive: expense.isSensitive,
      }))
    );

    await client.query(`
      select setval(
        'public.work_order_code_seq',
        greatest(
          110,
          coalesce(
            (select max(substring(code from '^WO-(\\\\d+)$')::integer) from public.work_orders),
            110
          )
        ),
        true
      )
    `);
    await client.query(
      'alter table public.work_orders enable trigger enforce_work_order_permissions'
    );
    await client.query(
      'alter table public.expenses enable trigger enforce_sensitive_expense_permissions'
    );

    await client.query('commit');
    console.log('Imported SFE seed data into Supabase.');
  } catch (error) {
    await client.query('rollback');
    throw error;
  } finally {
    await client.end();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
