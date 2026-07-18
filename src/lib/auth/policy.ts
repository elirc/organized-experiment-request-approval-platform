import { MockDatabase, RequestRecord, User, UserRole } from "@/lib/domain/types";

export function hasRole(user: User, role: UserRole): boolean {
  return user.roles.includes(role);
}

export function hasAnyRole(user: User, roles: UserRole[]): boolean {
  return roles.some((role) => user.roles.includes(role));
}

export function canManageWorkflowRules(user: User): boolean {
  return hasAnyRole(user, ["ADMIN", "SUPPORT"]);
}

export function canViewAuditLog(user: User): boolean {
  return hasAnyRole(user, ["ADMIN", "SUPPORT", "COMPLIANCE"]);
}

export function canManageDelegations(user: User): boolean {
  return hasAnyRole(user, ["ADMIN", "SUPPORT"]);
}

export function canReassignApprovals(user: User): boolean {
  return hasAnyRole(user, ["ADMIN", "SUPPORT"]);
}

export function canEditRequest(user: User, request: RequestRecord): boolean {
  return user.id === request.requesterId && ["DRAFT", "CHANGES_REQUESTED"].includes(request.status);
}

export function canViewRequest(user: User, request: RequestRecord, db: MockDatabase): boolean {
  if (user.id === request.requesterId || hasAnyRole(user, ["ADMIN", "SUPPORT"])) {
    return true;
  }

  return db.approvals.some(
    (approval) =>
      approval.requestId === request.id &&
      (approval.assignedToUserId === user.id || approval.originalAssigneeId === user.id),
  );
}

export function canTakeWorkflowAction(user: User, request: RequestRecord, db: MockDatabase): boolean {
  if (request.status !== "IN_REVIEW") {
    return false;
  }

  if (hasAnyRole(user, ["ADMIN", "SUPPORT"])) {
    return true;
  }

  return db.approvals.some(
    (approval) =>
      approval.requestId === request.id &&
      approval.status === "PENDING" &&
      (approval.assignedToUserId === user.id || approval.originalAssigneeId === user.id),
  );
}

export function canAddInternalComment(user: User): boolean {
  return hasAnyRole(user, ["MANAGER", "FINANCE", "IT", "COMPLIANCE", "ADMIN", "SUPPORT"]);
}

