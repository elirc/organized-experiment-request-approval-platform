import { getRequestTypeDefinition } from "@/lib/config/request-types";
import {
  ApprovalAssignment,
  MockDatabase,
  RequestRecord,
  RequestStatus,
  User,
  UserRole,
  WorkflowRule,
  WorkflowStepDefinition,
} from "@/lib/domain/types";
import { createNotification } from "@/lib/services/activity-service";
import { createId } from "@/lib/utils/ids";

function sortApprovals(assignments: ApprovalAssignment[]): ApprovalAssignment[] {
  return [...assignments].sort((left, right) => left.sequence - right.sequence);
}

export function getWorkflowRuleForRequestType(
  requestType: RequestRecord["requestType"],
  db: MockDatabase,
): WorkflowRule {
  const rule = db.workflowRules.find(
    (candidate) => candidate.requestType === requestType && candidate.active,
  );

  if (!rule) {
    throw new Error(`No active workflow rule for ${requestType}`);
  }

  return rule;
}

export function getCurrentAssignment(
  requestId: string,
  db: MockDatabase,
): ApprovalAssignment | undefined {
  return sortApprovals(db.approvals.filter((approval) => approval.requestId === requestId)).find(
    (approval) => approval.status === "PENDING",
  );
}

function getUsersByRole(role: UserRole, db: MockDatabase): User[] {
  return db.users.filter((user) => user.roles.includes(role));
}

function isDelegationActive(startDate: string, endDate: string): boolean {
  const now = new Date().toISOString().slice(0, 10);
  return startDate <= now && endDate >= now;
}

function resolveDelegation(userId: string, db: MockDatabase): string {
  const activeDelegation = db.delegations.find(
    (delegation) =>
      delegation.delegatorId === userId &&
      delegation.active &&
      isDelegationActive(delegation.startDate, delegation.endDate),
  );

  return activeDelegation?.delegateId ?? userId;
}

function resolveAssignee(
  step: WorkflowStepDefinition,
  requester: User,
  db: MockDatabase,
): { originalAssigneeId: string; assignedToUserId: string } {
  let originalAssigneeId = requester.managerId;

  if (step.assigneeSource === "ROLE_POOL") {
    originalAssigneeId = getUsersByRole(step.role, db)[0]?.id;
  }

  if (!originalAssigneeId) {
    const fallback = getUsersByRole("SUPPORT", db)[0] ?? getUsersByRole("ADMIN", db)[0];

    if (!fallback) {
      throw new Error(`No assignee found for step ${step.name}`);
    }

    originalAssigneeId = fallback.id;
  }

  return {
    originalAssigneeId,
    assignedToUserId: resolveDelegation(originalAssigneeId, db),
  };
}

export function buildAssignmentsForSubmission(
  request: RequestRecord,
  requester: User,
  rule: WorkflowRule,
  db: MockDatabase,
): ApprovalAssignment[] {
  return rule.steps.map((step, index) => {
    const assignee = resolveAssignee(step, requester, db);
    const now = new Date().toISOString();

    return {
      id: createId("approval"),
      requestId: request.id,
      stepId: step.id,
      stepName: step.name,
      role: step.role,
      sequence: index,
      originalAssigneeId: assignee.originalAssigneeId,
      assignedToUserId: assignee.assignedToUserId,
      status: "PENDING",
      createdAt: now,
      updatedAt: now,
    };
  });
}

export function getRequestSlaDueAt(rule: WorkflowRule): string {
  const due = new Date(Date.now() + rule.slaHours * 60 * 60 * 1000);
  return due.toISOString();
}

export function createSubmissionSummary(request: RequestRecord): string {
  const definition = getRequestTypeDefinition(request.requestType);
  const firstInterestingField = definition.fields
    .map((field) => request.formData[field.key])
    .find((value) => value?.trim());

  return firstInterestingField
    ? `${definition.shortLabel}: ${firstInterestingField}`
    : definition.description;
}

export function notifyCurrentAssignee(request: RequestRecord, db: MockDatabase): void {
  const assignment = getCurrentAssignment(request.id, db);

  if (!assignment) {
    return;
  }

  createNotification(db, {
    userId: assignment.assignedToUserId,
    title: "Approval needed",
    message: `${request.requestNumber} is waiting on ${assignment.stepName.toLowerCase()}.`,
    link: `/requests/${request.id}`,
  });
}

export function applyTerminalStatus(
  request: RequestRecord,
  status: Extract<RequestStatus, "APPROVED" | "REJECTED" | "CHANGES_REQUESTED">,
): void {
  request.status = status;
  request.currentStepIndex = null;
  request.updatedAt = new Date().toISOString();

  if (status === "APPROVED") {
    request.completedAt = new Date().toISOString();
  }
}

