import { getRequestTypeDefinition } from "@/lib/config/request-types";
import {
  ApprovalAssignment,
  CommentVisibility,
  MockDatabase,
  RequestListItem,
  RequestRecord,
  RequestTypeKey,
  TimelineItem,
  User,
} from "@/lib/domain/types";
import {
  canAddInternalComment,
  canEditRequest,
  canReassignApprovals,
  canTakeWorkflowAction,
  canViewRequest,
} from "@/lib/auth/policy";
import { readDatabase, updateDatabase } from "@/lib/data/store";
import { appendAuditEvent, createNotification } from "@/lib/services/activity-service";
import {
  applyTerminalStatus,
  buildAssignmentsForSubmission,
  createSubmissionSummary,
  getCurrentAssignment,
  getRequestSlaDueAt,
  getWorkflowRuleForRequestType,
  notifyCurrentAssignee,
} from "@/lib/services/workflow-service";
import { createId, createRequestNumber } from "@/lib/utils/ids";
import { isPastDue } from "@/lib/utils/format";

export interface RequestFilters {
  q?: string;
  status?: string;
  requestType?: string;
  owner?: "mine" | "all";
  assignment?: "mine" | "all";
}

export interface RequestMutationInput {
  requestId?: string;
  requestType: RequestTypeKey;
  title: string;
  summary?: string;
  formData: Record<string, string>;
  intent: "save_draft" | "submit";
}

export interface RequestActionInput {
  requestId: string;
  action: "approve" | "reject" | "request_changes" | "resubmit";
  comment?: string;
}

function requireValue<T>(value: T | undefined, message: string): T {
  if (!value) {
    throw new Error(message);
  }

  return value;
}

function getUserOrThrow(userId: string, db: MockDatabase): User {
  return requireValue(
    db.users.find((user) => user.id === userId),
    `User ${userId} not found`,
  );
}

function normalizeFormData(formData: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(formData).map(([key, value]) => [key, String(value ?? "").trim()]),
  );
}

function validateRequestFields(
  requestType: RequestTypeKey,
  title: string,
  formData: Record<string, string>,
): void {
  const definition = getRequestTypeDefinition(requestType);

  if (!title.trim()) {
    throw new Error("A request title is required.");
  }

  for (const field of definition.fields) {
    if (field.required && !String(formData[field.key] ?? "").trim()) {
      throw new Error(`${field.label} is required.`);
    }
  }

  if (requestType === "PURCHASE") {
    const amount = Number(formData.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Purchase amount must be a positive number.");
    }
  }
}

function createRequestTags(requestType: RequestTypeKey): string[] {
  return [requestType.toLowerCase().replaceAll("_", "-")];
}

function getVisibleRequestsForUser(user: User, db: MockDatabase): RequestRecord[] {
  return db.requests.filter((request) => canViewRequest(user, request, db));
}

export async function listRequests(
  user: User,
  filters: RequestFilters,
): Promise<RequestListItem[]> {
  const db = await readDatabase();
  const visibleRequests = getVisibleRequestsForUser(user, db);

  const filtered = visibleRequests.filter((request) => {
    const currentAssignment = getCurrentAssignment(request.id, db);
    const searchSpace = [request.requestNumber, request.title, request.summary].join(" ").toLowerCase();
    const matchesSearch = !filters.q || searchSpace.includes(filters.q.toLowerCase());
    const matchesStatus =
      !filters.status || filters.status === "ALL" || request.status === filters.status;
    const matchesType =
      !filters.requestType ||
      filters.requestType === "ALL" ||
      request.requestType === filters.requestType;
    const matchesOwner = filters.owner !== "mine" || request.requesterId === user.id;
    const matchesAssignment =
      filters.assignment !== "mine" ||
      Boolean(
        currentAssignment &&
          (currentAssignment.assignedToUserId === user.id ||
            currentAssignment.originalAssigneeId === user.id),
      );

    return (
      matchesSearch &&
      matchesStatus &&
      matchesType &&
      matchesOwner &&
      matchesAssignment
    );
  });

  return filtered
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .map((request) => {
      const currentAssignment = getCurrentAssignment(request.id, db);

      return {
        request,
        requester: getUserOrThrow(request.requesterId, db),
        currentAssignment,
        overdue: isPastDue(request.dueAt) && request.status === "IN_REVIEW",
        currentOwner: currentAssignment
          ? getUserOrThrow(currentAssignment.assignedToUserId, db)
          : undefined,
      };
    });
}

export async function getRequestDetail(requestId: string, user: User): Promise<{
  request: RequestRecord;
  requester: User;
  approvals: ApprovalAssignment[];
  comments: MockDatabase["comments"];
  attachments: MockDatabase["attachments"];
  timeline: TimelineItem[];
  currentAssignment?: ApprovalAssignment;
  canEdit: boolean;
  canAct: boolean;
  availableAssignees: User[];
}> {
  const db = await readDatabase();
  const request = requireValue(
    db.requests.find((candidate) => candidate.id === requestId),
    "Request not found.",
  );

  if (!canViewRequest(user, request, db)) {
    throw new Error("You do not have access to this request.");
  }

  const requester = getUserOrThrow(request.requesterId, db);
  const approvals = [...db.approvals.filter((approval) => approval.requestId === request.id)].sort(
    (left, right) => left.sequence - right.sequence,
  );
  const comments = [...db.comments.filter((comment) => comment.requestId === request.id)].sort(
    (left, right) => right.createdAt.localeCompare(left.createdAt),
  );
  const attachments = [
    ...db.attachments.filter((attachment) => attachment.requestId === request.id),
  ].sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  const auditItems: TimelineItem[] = db.auditEvents
    .filter((event) => event.entityType === "REQUEST" && event.entityId === request.id)
    .map((event) => ({
      id: event.id,
      kind: "audit",
      title: event.action.replaceAll("_", " "),
      body: Object.entries(event.metadata)
        .map(([key, value]) => `${key}: ${value}`)
        .join(" • "),
      actorName: getUserOrThrow(event.actorId, db).name,
      createdAt: event.createdAt,
    }));

  const commentItems: TimelineItem[] = comments.map((comment) => ({
    id: comment.id,
    kind: "comment",
    title: "Comment added",
    body: comment.body,
    actorName: getUserOrThrow(comment.authorId, db).name,
    createdAt: comment.createdAt,
    visibilityLabel:
      comment.visibility === "INTERNAL" ? "Internal note" : "Requester-visible comment",
  }));

  const timeline = [...auditItems, ...commentItems].sort((left, right) =>
    right.createdAt.localeCompare(left.createdAt),
  );

  return {
    request,
    requester,
    approvals,
    comments,
    attachments,
    timeline,
    currentAssignment: getCurrentAssignment(request.id, db),
    canEdit: canEditRequest(user, request),
    canAct: canTakeWorkflowAction(user, request, db),
    availableAssignees: db.users.filter((candidate) => candidate.id !== requester.id),
  };
}

export async function saveRequest(
  user: User,
  input: RequestMutationInput,
): Promise<{ requestId: string }> {
  const normalizedFormData = normalizeFormData(input.formData);

  if (input.intent === "submit") {
    validateRequestFields(input.requestType, input.title, normalizedFormData);
  }

  return updateDatabase(async (db) => {
    const now = new Date().toISOString();
    let request = input.requestId
      ? db.requests.find((candidate) => candidate.id === input.requestId)
      : undefined;

    if (request) {
      if (!canEditRequest(user, request)) {
        throw new Error("This request can no longer be edited.");
      }

      request.requestType = input.requestType;
      request.title = input.title.trim();
      request.summary = (input.summary?.trim() || request.summary || "").trim();
      request.formData = normalizedFormData;
      request.updatedAt = now;
      request.tags = createRequestTags(input.requestType);
    } else {
      request = {
        id: createId("request"),
        requestNumber: createRequestNumber(db.requests.length),
        requestType: input.requestType,
        title: input.title.trim(),
        summary: input.summary?.trim() || "",
        requesterId: user.id,
        status: "DRAFT",
        workflowRuleId: getWorkflowRuleForRequestType(input.requestType, db).id,
        currentStepIndex: null,
        formData: normalizedFormData,
        tags: createRequestTags(input.requestType),
        createdAt: now,
        updatedAt: now,
      };

      db.requests.unshift(request);
      appendAuditEvent(db, {
        entityType: "REQUEST",
        entityId: request.id,
        action: "REQUEST_CREATED",
        actorId: user.id,
        metadata: { requestNumber: request.requestNumber },
      });
    }

    if (input.intent === "save_draft") {
      request.status = "DRAFT";
      request.currentStepIndex = null;
      request.workflowRuleId = getWorkflowRuleForRequestType(input.requestType, db).id;
      appendAuditEvent(db, {
        entityType: "REQUEST",
        entityId: request.id,
        action: "DRAFT_SAVED",
        actorId: user.id,
        metadata: { requestNumber: request.requestNumber },
      });
      return { requestId: request.id };
    }

    const workflowRule = getWorkflowRuleForRequestType(request.requestType, db);
    request.workflowRuleId = workflowRule.id;
    request.status = "IN_REVIEW";
    request.currentStepIndex = workflowRule.steps.length ? 0 : null;
    request.submittedAt = now;
    request.completedAt = undefined;
    request.dueAt = getRequestSlaDueAt(workflowRule);
    request.summary = input.summary?.trim() || createSubmissionSummary(request);
    request.updatedAt = now;

    db.approvals = db.approvals.filter(
      (approval) => approval.requestId !== request.id || approval.status !== "PENDING",
    );
    db.approvals.push(...buildAssignmentsForSubmission(request, user, workflowRule, db));

    appendAuditEvent(db, {
      entityType: "REQUEST",
      entityId: request.id,
      action: "REQUEST_SUBMITTED",
      actorId: user.id,
      metadata: { requestNumber: request.requestNumber, requestType: request.requestType },
    });

    createNotification(db, {
      userId: request.requesterId,
      title: "Request submitted",
      message: `${request.requestNumber} entered approval routing.`,
      link: `/requests/${request.id}`,
    });
    notifyCurrentAssignee(request, db);

    return { requestId: request.id };
  });
}

export async function actOnRequest(user: User, input: RequestActionInput): Promise<void> {
  await updateDatabase(async (db) => {
    const request = requireValue(
      db.requests.find((candidate) => candidate.id === input.requestId),
      "Request not found.",
    );

    if (input.action === "resubmit") {
      if (!canEditRequest(user, request) || request.status !== "CHANGES_REQUESTED") {
        throw new Error("Only the requester can resubmit a changes-requested item.");
      }

      const workflowRule = getWorkflowRuleForRequestType(request.requestType, db);
      const requester = getUserOrThrow(request.requesterId, db);
      request.status = "IN_REVIEW";
      request.currentStepIndex = workflowRule.steps.length ? 0 : null;
      request.updatedAt = new Date().toISOString();
      request.submittedAt = new Date().toISOString();
      request.dueAt = getRequestSlaDueAt(workflowRule);
      db.approvals = db.approvals.filter((approval) => approval.requestId !== request.id);
      db.approvals.push(
        ...buildAssignmentsForSubmission(request, requester, workflowRule, db),
      );
      appendAuditEvent(db, {
        entityType: "REQUEST",
        entityId: request.id,
        action: "REQUEST_RESUBMITTED",
        actorId: user.id,
        metadata: { requestNumber: request.requestNumber },
      });
      notifyCurrentAssignee(request, db);
      return;
    }

    if (!canTakeWorkflowAction(user, request, db)) {
      throw new Error("You do not have permission to act on this request.");
    }

    const approval = requireValue(
      getCurrentAssignment(request.id, db),
      "No pending approval exists.",
    );
    const now = new Date().toISOString();

    approval.updatedAt = now;
    approval.actedAt = now;
    approval.actedByUserId = user.id;
    approval.comment = input.comment?.trim();

    if (input.action === "approve") {
      approval.status = "APPROVED";
      request.currentStepIndex = approval.sequence + 1;
      const nextApproval = [...db.approvals]
        .filter(
          (candidate) =>
            candidate.requestId === request.id && candidate.sequence > approval.sequence,
        )
        .sort((left, right) => left.sequence - right.sequence)[0];

      if (nextApproval) {
        request.status = "IN_REVIEW";
        request.updatedAt = now;
      } else {
        applyTerminalStatus(request, "APPROVED");
      }

      appendAuditEvent(db, {
        entityType: "REQUEST",
        entityId: request.id,
        action: "STEP_APPROVED",
        actorId: user.id,
        metadata: { stepName: approval.stepName, requestNumber: request.requestNumber },
      });

      createNotification(db, {
        userId: request.requesterId,
        title: "Approval step completed",
        message: `${approval.stepName} completed for ${request.requestNumber}.`,
        link: `/requests/${request.id}`,
      });
      notifyCurrentAssignee(request, db);
      return;
    }

    if (input.action === "reject") {
      approval.status = "REJECTED";
      applyTerminalStatus(request, "REJECTED");
      appendAuditEvent(db, {
        entityType: "REQUEST",
        entityId: request.id,
        action: "REQUEST_REJECTED",
        actorId: user.id,
        metadata: { stepName: approval.stepName, requestNumber: request.requestNumber },
      });
      createNotification(db, {
        userId: request.requesterId,
        title: "Request rejected",
        message: `${request.requestNumber} was rejected at ${approval.stepName.toLowerCase()}.`,
        link: `/requests/${request.id}`,
      });
      return;
    }

    approval.status = "CHANGES_REQUESTED";
    applyTerminalStatus(request, "CHANGES_REQUESTED");
    appendAuditEvent(db, {
      entityType: "REQUEST",
      entityId: request.id,
      action: "CHANGES_REQUESTED",
      actorId: user.id,
      metadata: { stepName: approval.stepName, requestNumber: request.requestNumber },
    });
    createNotification(db, {
      userId: request.requesterId,
      title: "Changes requested",
      message: `${request.requestNumber} needs updates before approval can continue.`,
      link: `/requests/${request.id}`,
    });
  });
}

export async function addComment(
  user: User,
  requestId: string,
  body: string,
  visibility: CommentVisibility,
): Promise<void> {
  await updateDatabase(async (db) => {
    const request = requireValue(
      db.requests.find((candidate) => candidate.id === requestId),
      "Request not found.",
    );

    if (!canViewRequest(user, request, db)) {
      throw new Error("You do not have access to comment on this request.");
    }

    if (visibility === "INTERNAL" && !canAddInternalComment(user)) {
      throw new Error("You do not have permission to add internal notes.");
    }

    db.comments.unshift({
      id: createId("comment"),
      requestId,
      authorId: user.id,
      visibility,
      body: body.trim(),
      createdAt: new Date().toISOString(),
    });

    appendAuditEvent(db, {
      entityType: "REQUEST",
      entityId: request.id,
      action: visibility === "INTERNAL" ? "INTERNAL_NOTE_ADDED" : "COMMENT_ADDED",
      actorId: user.id,
      metadata: { requestNumber: request.requestNumber },
    });
  });
}

export async function attachFileMetadata(
  user: User,
  requestId: string,
  fileName: string,
  storedFileName: string,
  contentType: string,
  sizeBytes: number,
): Promise<void> {
  await updateDatabase(async (db) => {
    const request = requireValue(
      db.requests.find((candidate) => candidate.id === requestId),
      "Request not found.",
    );

    if (!canViewRequest(user, request, db)) {
      throw new Error("You do not have permission to attach files to this request.");
    }

    db.attachments.unshift({
      id: createId("attachment"),
      requestId,
      fileName,
      storedFileName,
      contentType,
      sizeBytes,
      uploadedById: user.id,
      createdAt: new Date().toISOString(),
    });

    appendAuditEvent(db, {
      entityType: "REQUEST",
      entityId: request.id,
      action: "ATTACHMENT_UPLOADED",
      actorId: user.id,
      metadata: { requestNumber: request.requestNumber, fileName },
    });
  });
}

export async function reassignCurrentApproval(
  user: User,
  requestId: string,
  newAssigneeId: string,
  note: string,
): Promise<void> {
  await updateDatabase(async (db) => {
    if (!canReassignApprovals(user)) {
      throw new Error("You do not have permission to reassign approvals.");
    }

    const request = requireValue(
      db.requests.find((candidate) => candidate.id === requestId),
      "Request not found.",
    );
    const approval = requireValue(
      getCurrentAssignment(requestId, db),
      "There is no pending assignment to reassign.",
    );
    const newAssignee = getUserOrThrow(newAssigneeId, db);

    approval.assignedToUserId = newAssignee.id;
    approval.reassignedByUserId = user.id;
    approval.status = "REASSIGNED";
    approval.updatedAt = new Date().toISOString();

    db.approvals.push({
      ...approval,
      id: createId("approval"),
      status: "PENDING",
      assignedToUserId: newAssignee.id,
      originalAssigneeId: newAssignee.id,
      reassignedByUserId: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      actedAt: undefined,
      actedByUserId: undefined,
      comment: undefined,
    });

    appendAuditEvent(db, {
      entityType: "REQUEST",
      entityId: request.id,
      action: "APPROVAL_REASSIGNED",
      actorId: user.id,
      metadata: {
        requestNumber: request.requestNumber,
        newAssignee: newAssignee.name,
        note: note.trim() || "No reason supplied",
      },
    });

    createNotification(db, {
      userId: newAssignee.id,
      title: "Approval reassigned to you",
      message: `${request.requestNumber} now requires your review.`,
      link: `/requests/${request.id}`,
    });
  });
}

