import {
  canManageDelegations,
  canManageWorkflowRules,
  canViewAuditLog,
} from "@/lib/auth/policy";
import { readDatabase, updateDatabase } from "@/lib/data/store";
import { User, WorkflowRule } from "@/lib/domain/types";
import { appendAuditEvent } from "@/lib/services/activity-service";
import { createId } from "@/lib/utils/ids";

export async function getWorkflowRules(user: User) {
  if (!canManageWorkflowRules(user)) {
    throw new Error("You do not have access to workflow configuration.");
  }

  const db = await readDatabase();
  return db.workflowRules.sort((left, right) => left.requestType.localeCompare(right.requestType));
}

export async function updateWorkflowRule(user: User, input: WorkflowRule): Promise<void> {
  if (!canManageWorkflowRules(user)) {
    throw new Error("You do not have access to workflow configuration.");
  }

  await updateDatabase(async (db) => {
    const existingRule = db.workflowRules.find((rule) => rule.id === input.id);

    if (!existingRule) {
      throw new Error("Workflow rule not found.");
    }

    existingRule.name = input.name;
    existingRule.description = input.description;
    existingRule.active = input.active;
    existingRule.slaHours = Number(input.slaHours);
    existingRule.steps = input.steps;
    existingRule.version += 1;
    existingRule.updatedAt = new Date().toISOString();

    appendAuditEvent(db, {
      entityType: "WORKFLOW_RULE",
      entityId: existingRule.id,
      action: "WORKFLOW_RULE_UPDATED",
      actorId: user.id,
      metadata: { requestType: existingRule.requestType, version: String(existingRule.version) },
    });
  });
}

export async function getDelegationData(user: User) {
  if (!canManageDelegations(user)) {
    throw new Error("You do not have access to delegations.");
  }

  const db = await readDatabase();
  return {
    users: db.users,
    delegations: db.delegations.sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
  };
}

export async function createDelegation(
  user: User,
  input: {
    delegatorId: string;
    delegateId: string;
    startDate: string;
    endDate: string;
    reason: string;
  },
): Promise<void> {
  if (!canManageDelegations(user)) {
    throw new Error("You do not have access to delegations.");
  }

  await updateDatabase(async (db) => {
    db.delegations.unshift({
      id: createId("delegation"),
      delegatorId: input.delegatorId,
      delegateId: input.delegateId,
      startDate: input.startDate,
      endDate: input.endDate,
      reason: input.reason,
      active: true,
      createdById: user.id,
      createdAt: new Date().toISOString(),
    });

    appendAuditEvent(db, {
      entityType: "DELEGATION",
      entityId: input.delegatorId,
      action: "DELEGATION_CREATED",
      actorId: user.id,
      metadata: { delegateId: input.delegateId },
    });
  });
}

export async function getAuditData(user: User) {
  if (!canViewAuditLog(user)) {
    throw new Error("You do not have access to audit history.");
  }

  const db = await readDatabase();
  return {
    events: db.auditEvents.slice(0, 100),
    users: db.users,
  };
}

