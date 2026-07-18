import {
  AssigneeSource,
  RequestStatus,
  RequestTypeKey,
  UserRole,
  WorkflowRule,
  WorkflowStepDefinition,
} from "@/lib/domain/types";

export interface RequestFieldDefinition {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "number" | "date";
  required?: boolean;
  placeholder?: string;
  description?: string;
  options?: Array<{ label: string; value: string }>;
}

export interface RequestTypeDefinition {
  key: RequestTypeKey;
  label: string;
  shortLabel: string;
  description: string;
  defaultTitle: string;
  fields: RequestFieldDefinition[];
}

function step(
  id: string,
  name: string,
  role: UserRole,
  assigneeSource: AssigneeSource,
): WorkflowStepDefinition {
  return { id, name, role, assigneeSource };
}

export const REQUEST_TYPE_DEFINITIONS: Record<RequestTypeKey, RequestTypeDefinition> = {
  SOFTWARE_ACCESS: {
    key: "SOFTWARE_ACCESS",
    label: "Software Access Request",
    shortLabel: "Software Access",
    description: "Provision access to internal or vendor software with manager and IT review.",
    defaultTitle: "New software access request",
    fields: [
      { key: "softwareName", label: "Software name", type: "text", required: true, placeholder: "Example: Figma Enterprise" },
      {
        key: "accessLevel",
        label: "Access level",
        type: "select",
        required: true,
        options: [
          { label: "Viewer", value: "viewer" },
          { label: "Editor", value: "editor" },
          { label: "Admin", value: "admin" },
        ],
      },
      { key: "environment", label: "Environment", type: "text", placeholder: "Production, sandbox, finance tenant" },
      {
        key: "businessJustification",
        label: "Business justification",
        type: "textarea",
        required: true,
        placeholder: "Describe why this access is needed and how it supports the role.",
      },
      { key: "neededBy", label: "Needed by", type: "date" },
    ],
  },
  PURCHASE: {
    key: "PURCHASE",
    label: "Purchase Request",
    shortLabel: "Purchase",
    description: "Request budget approval and finance review for tools, equipment, or services.",
    defaultTitle: "New purchase request",
    fields: [
      { key: "itemName", label: "Item or service", type: "text", required: true, placeholder: "Example: Laptops for new hires" },
      { key: "vendor", label: "Vendor", type: "text", required: true, placeholder: "Example: Dell" },
      { key: "amount", label: "Estimated amount (USD)", type: "number", required: true },
      { key: "neededBy", label: "Needed by", type: "date" },
      {
        key: "businessJustification",
        label: "Business justification",
        type: "textarea",
        required: true,
        placeholder: "Describe the business benefit and urgency.",
      },
    ],
  },
  ONBOARDING: {
    key: "ONBOARDING",
    label: "Onboarding Request",
    shortLabel: "Onboarding",
    description: "Coordinate onboarding tasks for a new team member across manager and IT stakeholders.",
    defaultTitle: "New onboarding request",
    fields: [
      { key: "newHireName", label: "New hire name", type: "text", required: true, placeholder: "Example: Jordan Lee" },
      { key: "startDate", label: "Start date", type: "date", required: true },
      { key: "department", label: "Department", type: "text", required: true, placeholder: "Example: Revenue Operations" },
      {
        key: "equipmentNeeded",
        label: "Equipment needed",
        type: "textarea",
        placeholder: "Laptop, monitor, badge, desk setup, mobile device, etc.",
      },
      {
        key: "accessBundle",
        label: "Access bundle",
        type: "text",
        placeholder: "Example: Sales stack standard access",
      },
    ],
  },
  POLICY_EXCEPTION: {
    key: "POLICY_EXCEPTION",
    label: "Policy Exception Request",
    shortLabel: "Policy Exception",
    description: "Request an exception to a policy with manager and compliance review.",
    defaultTitle: "New policy exception request",
    fields: [
      { key: "policyName", label: "Policy name", type: "text", required: true, placeholder: "Example: Procurement policy section 4.2" },
      {
        key: "exceptionReason",
        label: "Exception reason",
        type: "textarea",
        required: true,
        placeholder: "Explain the situation and why an exception is needed.",
      },
      {
        key: "riskMitigation",
        label: "Risk mitigation",
        type: "textarea",
        required: true,
        placeholder: "Explain how risks will be reduced or monitored.",
      },
      { key: "requestedUntil", label: "Requested until", type: "date" },
    ],
  },
};

export const REQUEST_STATUSES: RequestStatus[] = [
  "DRAFT",
  "IN_REVIEW",
  "APPROVED",
  "REJECTED",
  "CHANGES_REQUESTED",
];

export const ROLE_LABELS: Record<UserRole, string> = {
  EMPLOYEE: "Employee",
  MANAGER: "Manager",
  FINANCE: "Finance",
  IT: "IT",
  COMPLIANCE: "Compliance",
  ADMIN: "Admin",
  SUPPORT: "Support",
};

export const STATUS_LABELS: Record<RequestStatus, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CHANGES_REQUESTED: "Changes Requested",
};

export function getRequestTypeDefinition(type: RequestTypeKey): RequestTypeDefinition {
  return REQUEST_TYPE_DEFINITIONS[type];
}

export function getDefaultWorkflowRules(nowIso: string): WorkflowRule[] {
  return [
    {
      id: "wr-software-access",
      requestType: "SOFTWARE_ACCESS",
      name: "Software access review",
      description: "Manager confirms need, then IT validates provisioning risk and feasibility.",
      active: true,
      version: 1,
      slaHours: 48,
      updatedAt: nowIso,
      steps: [
        step("manager-review", "Manager review", "MANAGER", "REQUESTER_MANAGER"),
        step("it-approval", "IT approval", "IT", "ROLE_POOL"),
      ],
    },
    {
      id: "wr-purchase",
      requestType: "PURCHASE",
      name: "Purchase routing",
      description: "Manager validates business need, then finance reviews budget impact.",
      active: true,
      version: 1,
      slaHours: 72,
      updatedAt: nowIso,
      steps: [
        step("manager-review", "Manager review", "MANAGER", "REQUESTER_MANAGER"),
        step("finance-review", "Finance approval", "FINANCE", "ROLE_POOL"),
      ],
    },
    {
      id: "wr-onboarding",
      requestType: "ONBOARDING",
      name: "Onboarding provisioning",
      description: "Manager confirms onboarding scope, then IT executes provisioning tasks.",
      active: true,
      version: 1,
      slaHours: 120,
      updatedAt: nowIso,
      steps: [
        step("manager-review", "Manager review", "MANAGER", "REQUESTER_MANAGER"),
        step("it-setup", "IT setup review", "IT", "ROLE_POOL"),
      ],
    },
    {
      id: "wr-policy-exception",
      requestType: "POLICY_EXCEPTION",
      name: "Policy exception review",
      description: "Manager validates business context, then compliance evaluates the exception request.",
      active: true,
      version: 1,
      slaHours: 96,
      updatedAt: nowIso,
      steps: [
        step("manager-review", "Manager review", "MANAGER", "REQUESTER_MANAGER"),
        step("compliance-review", "Compliance review", "COMPLIANCE", "ROLE_POOL"),
      ],
    },
  ];
}

