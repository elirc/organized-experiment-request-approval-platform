export type UserRole =
  | "EMPLOYEE"
  | "MANAGER"
  | "FINANCE"
  | "IT"
  | "COMPLIANCE"
  | "ADMIN"
  | "SUPPORT";

export type RequestTypeKey =
  | "SOFTWARE_ACCESS"
  | "PURCHASE"
  | "ONBOARDING"
  | "POLICY_EXCEPTION";

export type RequestStatus =
  | "DRAFT"
  | "IN_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "CHANGES_REQUESTED";

export type ApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CHANGES_REQUESTED"
  | "REASSIGNED"
  | "SKIPPED";

export type CommentVisibility = "REQUESTER_VISIBLE" | "INTERNAL";
export type AssigneeSource = "REQUESTER_MANAGER" | "ROLE_POOL";

export interface User {
  id: string;
  name: string;
  email: string;
  title: string;
  department: string;
  managerId?: string;
  roles: UserRole[];
}

export interface WorkflowStepDefinition {
  id: string;
  name: string;
  role: UserRole;
  assigneeSource: AssigneeSource;
}

export interface WorkflowRule {
  id: string;
  requestType: RequestTypeKey;
  name: string;
  description: string;
  active: boolean;
  version: number;
  slaHours: number;
  steps: WorkflowStepDefinition[];
  updatedAt: string;
}

export interface RequestRecord {
  id: string;
  requestNumber: string;
  requestType: RequestTypeKey;
  title: string;
  summary: string;
  requesterId: string;
  status: RequestStatus;
  workflowRuleId: string;
  currentStepIndex: number | null;
  formData: Record<string, string>;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  completedAt?: string;
  dueAt?: string;
}

export interface ApprovalAssignment {
  id: string;
  requestId: string;
  stepId: string;
  stepName: string;
  role: UserRole;
  sequence: number;
  originalAssigneeId: string;
  assignedToUserId: string;
  status: ApprovalStatus;
  actedByUserId?: string;
  actedAt?: string;
  comment?: string;
  reassignedByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentRecord {
  id: string;
  requestId: string;
  authorId: string;
  visibility: CommentVisibility;
  body: string;
  createdAt: string;
}

export interface AttachmentRecord {
  id: string;
  requestId: string;
  fileName: string;
  storedFileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedById: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  entityType: "REQUEST" | "WORKFLOW_RULE" | "DELEGATION" | "AUTH";
  entityId: string;
  action: string;
  actorId: string;
  createdAt: string;
  metadata: Record<string, string>;
}

export interface DelegationRule {
  id: string;
  delegatorId: string;
  delegateId: string;
  reason: string;
  startDate: string;
  endDate: string;
  active: boolean;
  createdById: string;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  link: string;
  readAt?: string;
  createdAt: string;
}

export interface MockDatabase {
  meta: {
    version: number;
    updatedAt: string;
  };
  users: User[];
  workflowRules: WorkflowRule[];
  requests: RequestRecord[];
  approvals: ApprovalAssignment[];
  comments: CommentRecord[];
  attachments: AttachmentRecord[];
  auditEvents: AuditEvent[];
  delegations: DelegationRule[];
  notifications: NotificationRecord[];
}

export interface RequestListItem {
  request: RequestRecord;
  requester: User;
  currentAssignment?: ApprovalAssignment;
  overdue: boolean;
  currentOwner?: User;
}

export interface TimelineItem {
  id: string;
  kind: "audit" | "comment";
  title: string;
  body: string;
  actorName: string;
  createdAt: string;
  visibilityLabel?: string;
}

