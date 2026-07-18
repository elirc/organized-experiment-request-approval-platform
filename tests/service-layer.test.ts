import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  canEditRequest,
  canTakeWorkflowAction,
  canViewRequest,
} from "@/lib/auth/policy";
import { readDatabase } from "@/lib/data/store";
import {
  saveRequest,
  actOnRequest,
  addComment,
  reassignCurrentApproval,
} from "@/lib/services/request-service";
import {
  createDelegation,
  getAuditData,
  getWorkflowRules,
  updateWorkflowRule,
} from "@/lib/services/admin-service";
import {
  buildRequestExportCsv,
  getReportingData,
} from "@/lib/services/reporting-service";
import {
  buildAssignmentsForSubmission,
  getWorkflowRuleForRequestType,
} from "@/lib/services/workflow-service";

function serialTest(name: string, fn: () => Promise<void> | void) {
  return test(name, { concurrency: false }, fn);
}

async function withIsolatedStore<T>(
  label: string,
  callback: () => Promise<T>,
): Promise<T> {
  const directory = path.join(
    os.tmpdir(),
    `rap-tests-${label}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  );

  process.env.RAP_DATA_DIRECTORY = directory;

  try {
    return await callback();
  } finally {
    delete process.env.RAP_DATA_DIRECTORY;
    await fs.rm(directory, { recursive: true, force: true });
  }
}

serialTest("policy helpers enforce visibility, editability, and action ownership", async () => {
  await withIsolatedStore("policy", async () => {
    const db = await readDatabase();
    const alice = db.users.find((user) => user.id === "user-alice");
    const ian = db.users.find((user) => user.id === "user-ian");
    const fiona = db.users.find((user) => user.id === "user-fiona");
    const softwareRequest = db.requests.find((request) => request.id === "req-software-1");
    const draftPurchase = db.requests.find((request) => request.id === "req-purchase-1");

    assert.ok(alice && ian && fiona && softwareRequest && draftPurchase);

    assert.equal(canViewRequest(alice, softwareRequest, db), true);
    assert.equal(canViewRequest(ian, softwareRequest, db), true);
    assert.equal(canViewRequest(fiona, softwareRequest, db), false);
    assert.equal(canEditRequest(alice, draftPurchase), true);
    assert.equal(canTakeWorkflowAction(ian, softwareRequest, db), true);
    assert.equal(canTakeWorkflowAction(alice, softwareRequest, db), false);
  });
});

serialTest("workflow assignment generation respects delegation and role pools", async () => {
  await withIsolatedStore("workflow", async () => {
    const db = await readDatabase();
    const alice = db.users.find((user) => user.id === "user-alice");
    const draftPurchase = db.requests.find((request) => request.id === "req-purchase-1");

    assert.ok(alice && draftPurchase);

    const rule = getWorkflowRuleForRequestType("PURCHASE", db);
    const assignments = buildAssignmentsForSubmission(draftPurchase, alice, rule, db);

    assert.equal(assignments.length, 2);
    assert.equal(assignments[0]?.stepName, "Manager review");
    assert.equal(assignments[0]?.originalAssigneeId, "user-marcus");
    assert.equal(assignments[0]?.assignedToUserId, "user-sam");
    assert.equal(assignments[1]?.role, "FINANCE");
    assert.equal(assignments[1]?.assignedToUserId, "user-fiona");
  });
});

serialTest("submitting a request creates runtime approvals and notifications", async () => {
  await withIsolatedStore("submit", async () => {
    const dbBefore = await readDatabase();
    const alice = dbBefore.users.find((user) => user.id === "user-alice");

    assert.ok(alice);

    const result = await saveRequest(alice, {
      requestType: "PURCHASE",
      title: "Conference booth purchase",
      summary: "Procurement for FY27 kickoff event",
      formData: {
        itemName: "Booth design and build",
        vendor: "ExpoWorks",
        amount: "14000",
        neededBy: "2026-05-14",
        businessJustification: "Revenue team needs event presence for pipeline generation.",
      },
      intent: "submit",
    });

    const dbAfter = await readDatabase();
    const createdRequest = dbAfter.requests.find((request) => request.id === result.requestId);
    const approvals = dbAfter.approvals.filter((approval) => approval.requestId === result.requestId);
    const currentNotification = dbAfter.notifications.find(
      (notification) =>
        notification.link === `/requests/${result.requestId}` &&
        notification.userId === "user-sam",
    );

    assert.ok(createdRequest);
    assert.equal(createdRequest.status, "IN_REVIEW");
    assert.ok(createdRequest.submittedAt);
    assert.equal(approvals.length, 2);
    assert.ok(currentNotification);
  });
});

serialTest("approving the last pending step completes the request", async () => {
  await withIsolatedStore("approve", async () => {
    const dbBefore = await readDatabase();
    const ian = dbBefore.users.find((user) => user.id === "user-ian");

    assert.ok(ian);

    await actOnRequest(ian, {
      requestId: "req-software-1",
      action: "approve",
      comment: "Provisioning approved",
    });

    const dbAfter = await readDatabase();
    const request = dbAfter.requests.find((candidate) => candidate.id === "req-software-1");
    const itAssignment = dbAfter.approvals.find(
      (approval) => approval.requestId === "req-software-1" && approval.stepName === "IT approval",
    );

    assert.ok(request && itAssignment);
    assert.equal(request.status, "APPROVED");
    assert.ok(request.completedAt);
    assert.equal(itAssignment.status, "APPROVED");
    assert.equal(itAssignment.actedByUserId, "user-ian");
  });
});

serialTest("resubmitting a changes-requested request rebuilds fresh assignments", async () => {
  await withIsolatedStore("resubmit", async () => {
    const dbBefore = await readDatabase();
    const marcus = dbBefore.users.find((user) => user.id === "user-marcus");

    assert.ok(marcus);

    await actOnRequest(marcus, {
      requestId: "req-policy-1",
      action: "resubmit",
      comment: "Updated with stronger mitigation and expiration date",
    });

    const dbAfter = await readDatabase();
    const request = dbAfter.requests.find((candidate) => candidate.id === "req-policy-1");
    const approvals = dbAfter.approvals.filter((approval) => approval.requestId === "req-policy-1");
    const pendingAssignments = approvals.filter((approval) => approval.status === "PENDING");

    assert.ok(request);
    assert.equal(request.status, "IN_REVIEW");
    assert.equal(approvals.length, 2);
    assert.equal(pendingAssignments.length, 2);
    assert.equal(pendingAssignments[0]?.assignedToUserId, "user-sam");
  });
});

serialTest("saving an invalid submitted purchase request fails validation", async () => {
  await withIsolatedStore("validation", async () => {
    const db = await readDatabase();
    const alice = db.users.find((user) => user.id === "user-alice");

    assert.ok(alice);

    await assert.rejects(
      saveRequest(alice, {
        requestType: "PURCHASE",
        title: "Broken purchase request",
        formData: {
          itemName: "Conference booths",
          vendor: "ExpoWorks",
          amount: "-10",
          businessJustification: "Should fail validation",
        },
        intent: "submit",
      }),
      /positive number/i,
    );
  });
});

serialTest("reassigning the current approval leaves an audit trail and a fresh pending assignment", async () => {
  await withIsolatedStore("reassign", async () => {
    const dbBefore = await readDatabase();
    const olivia = dbBefore.users.find((user) => user.id === "user-olivia");

    assert.ok(olivia);

    await reassignCurrentApproval(
      olivia,
      "req-software-1",
      "user-fiona",
      "Finance is covering queue triage for this case.",
    );

    const dbAfter = await readDatabase();
    const requestApprovals = dbAfter.approvals.filter(
      (approval) => approval.requestId === "req-software-1",
    );
    const pendingApproval = requestApprovals.find((approval) => approval.status === "PENDING");
    const reassignedRecord = requestApprovals.find((approval) => approval.status === "REASSIGNED");
    const notification = dbAfter.notifications.find(
      (candidate) =>
        candidate.userId === "user-fiona" &&
        candidate.link === "/requests/req-software-1",
    );
    const auditEvent = dbAfter.auditEvents.find(
      (event) =>
        event.entityId === "req-software-1" &&
        event.action === "APPROVAL_REASSIGNED",
    );

    assert.ok(pendingApproval);
    assert.ok(reassignedRecord);
    assert.equal(pendingApproval.assignedToUserId, "user-fiona");
    assert.equal(reassignedRecord.reassignedByUserId, "user-olivia");
    assert.ok(notification);
    assert.ok(auditEvent);
  });
});

serialTest("internal comments are restricted and requester-visible comments are audited", async () => {
  await withIsolatedStore("comments", async () => {
    const dbBefore = await readDatabase();
    const alice = dbBefore.users.find((user) => user.id === "user-alice");
    const ian = dbBefore.users.find((user) => user.id === "user-ian");

    assert.ok(alice && ian);

    await assert.rejects(
      addComment(alice, "req-software-1", "Internal-only note", "INTERNAL"),
      /internal notes/i,
    );

    await addComment(ian, "req-software-1", "Provisioning checklist is complete.", "REQUESTER_VISIBLE");

    const dbAfter = await readDatabase();
    const comment = dbAfter.comments.find(
      (candidate) =>
        candidate.requestId === "req-software-1" &&
        candidate.authorId === "user-ian" &&
        candidate.body.includes("Provisioning checklist"),
    );
    const auditEvent = dbAfter.auditEvents.find(
      (event) =>
        event.entityId === "req-software-1" &&
        event.action === "COMMENT_ADDED" &&
        event.actorId === "user-ian",
    );

    assert.ok(comment);
    assert.equal(comment.visibility, "REQUESTER_VISIBLE");
    assert.ok(auditEvent);
  });
});

serialTest("admin workflow rule updates increment versions and emit audit events", async () => {
  await withIsolatedStore("admin-rule", async () => {
    const dbBefore = await readDatabase();
    const olivia = dbBefore.users.find((user) => user.id === "user-olivia");
    const alice = dbBefore.users.find((user) => user.id === "user-alice");

    assert.ok(olivia && alice);

    const rules = await getWorkflowRules(olivia);
    const purchaseRule = rules.find((rule) => rule.id === "wr-purchase");

    assert.ok(purchaseRule);

    await assert.rejects(getWorkflowRules(alice), /workflow configuration/i);

    await updateWorkflowRule(olivia, {
      ...purchaseRule,
      name: "Purchase routing with finance gate",
      slaHours: purchaseRule.slaHours + 24,
    });

    const dbAfter = await readDatabase();
    const updatedRule = dbAfter.workflowRules.find((rule) => rule.id === "wr-purchase");
    const auditEvent = dbAfter.auditEvents.find(
      (event) =>
        event.entityType === "WORKFLOW_RULE" &&
        event.entityId === "wr-purchase" &&
        event.action === "WORKFLOW_RULE_UPDATED",
    );

    assert.ok(updatedRule);
    assert.equal(updatedRule.name, "Purchase routing with finance gate");
    assert.equal(updatedRule.version, purchaseRule.version + 1);
    assert.ok(auditEvent);
  });
});

serialTest("delegation creation and audit access respect admin-style permissions", async () => {
  await withIsolatedStore("delegation-admin", async () => {
    const dbBefore = await readDatabase();
    const olivia = dbBefore.users.find((user) => user.id === "user-olivia");
    const clara = dbBefore.users.find((user) => user.id === "user-clara");
    const alice = dbBefore.users.find((user) => user.id === "user-alice");

    assert.ok(olivia && clara && alice);

    await createDelegation(olivia, {
      delegatorId: "user-ian",
      delegateId: "user-fiona",
      startDate: "2026-04-01",
      endDate: "2026-04-03",
      reason: "Cross-functional vacation coverage",
    });

    await assert.rejects(
      createDelegation(alice, {
        delegatorId: "user-ian",
        delegateId: "user-fiona",
        startDate: "2026-04-01",
        endDate: "2026-04-03",
        reason: "Should not be allowed",
      }),
      /delegations/i,
    );

    const auditData = await getAuditData(clara);
    await assert.rejects(getAuditData(alice), /audit history/i);

    const delegation = auditData.events.find(
      (event) =>
        event.entityType === "DELEGATION" &&
        event.action === "DELEGATION_CREATED" &&
        event.metadata.delegateId === "user-fiona",
    );

    assert.ok(delegation);
  });
});

serialTest("reporting data and CSV export only include requests visible to the current user", async () => {
  await withIsolatedStore("reporting", async () => {
    const db = await readDatabase();
    const alice = db.users.find((user) => user.id === "user-alice");
    const fiona = db.users.find((user) => user.id === "user-fiona");

    assert.ok(alice && fiona);

    const aliceReporting = await getReportingData(alice);
    const fionaReporting = await getReportingData(fiona);
    const aliceCsv = await buildRequestExportCsv(alice);
    const fionaCsv = await buildRequestExportCsv(fiona);

    assert.equal(aliceReporting.totalsByStatus.DRAFT, 1);
    assert.equal(aliceReporting.totalsByStatus.IN_REVIEW, 1);
    assert.equal(fionaReporting.totalsByStatus.DRAFT, 0);
    assert.equal(fionaReporting.totalsByStatus.IN_REVIEW, 0);
    assert.match(aliceCsv, /REQ-1024/);
    assert.match(aliceCsv, /REQ-1025/);
    assert.doesNotMatch(fionaCsv, /REQ-1024/);
    assert.doesNotMatch(fionaCsv, /REQ-1025/);
  });
});
