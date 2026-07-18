import Link from "next/link";

import { RequestActionPanel } from "@/components/request-action-panel";
import { RolePill } from "@/components/role-pill";
import { SlaBadge } from "@/components/sla-badge";
import { StatusBadge } from "@/components/status-badge";
import { Timeline } from "@/components/timeline";
import { canAddInternalComment, canReassignApprovals } from "@/lib/auth/policy";
import { getRequestTypeDefinition } from "@/lib/config/request-types";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getRequestDetail } from "@/lib/services/request-service";
import { formatCurrency, formatDateTime, isPastDue } from "@/lib/utils/format";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuthenticatedUser();
  const detail = await getRequestDetail(id, user);
  const definition = getRequestTypeDefinition(detail.request.requestType);
  const allowResubmit =
    detail.request.status === "CHANGES_REQUESTED" && detail.request.requesterId === user.id;
  const allowInternalNotes = canAddInternalComment(user);

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">{detail.request.requestNumber}</p>
          <h1 className="page-title">{detail.request.title}</h1>
          <p className="muted">{detail.request.summary}</p>
        </div>
        <div className="action-row">
          <StatusBadge status={detail.request.status} />
          <SlaBadge
            dueAt={detail.request.dueAt}
            overdue={isPastDue(detail.request.dueAt) && detail.request.status === "IN_REVIEW"}
          />
          {detail.canEdit ? (
            <Link className="secondary-button" href={`/requests/${detail.request.id}/edit`}>
              Edit
            </Link>
          ) : null}
        </div>
      </section>

      <section className="detail-grid">
        <div className="panel stack-lg">
          <div className="field-grid two-col">
            <div>
              <p className="field-label">Request type</p>
              <p className="field-value">{definition.label}</p>
            </div>
            <div>
              <p className="field-label">Requester</p>
              <p className="field-value">{detail.requester.name}</p>
            </div>
            <div>
              <p className="field-label">Created</p>
              <p className="field-value">{formatDateTime(detail.request.createdAt)}</p>
            </div>
            <div>
              <p className="field-label">Due</p>
              <p className="field-value">{formatDateTime(detail.request.dueAt)}</p>
            </div>
          </div>

          <div className="panel stack-md">
            <div>
              <h3>Request data</h3>
              <p className="muted">
                Type-specific data stays flexible, but the request container and workflow records stay stable.
              </p>
            </div>
            <div className="field-grid two-col">
              {definition.fields.map((field) => (
                <div key={field.key}>
                  <p className="field-label">{field.label}</p>
                  <p className="field-value">
                    {field.key === "amount"
                      ? formatCurrency(detail.request.formData[field.key])
                      : detail.request.formData[field.key] || "Not provided"}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="panel stack-md">
            <div>
              <h3>Approval assignments</h3>
              <p className="muted">
                Runtime assignments make it easy to answer who owns the request right now and what already happened.
              </p>
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>Step</th>
                  <th>Role</th>
                  <th>Assigned To</th>
                  <th>Status</th>
                  <th>Comment</th>
                </tr>
              </thead>
              <tbody>
                {detail.approvals.map((approval) => (
                  <tr key={approval.id}>
                    <td>{approval.stepName}</td>
                    <td>
                      <RolePill role={approval.role} />
                    </td>
                    <td>{detail.availableAssignees.find((candidate) => candidate.id === approval.assignedToUserId)?.name ?? approval.assignedToUserId}</td>
                    <td>{approval.status}</td>
                    <td>{approval.comment ?? "No comment"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Timeline items={detail.timeline} />
        </div>

        <div className="stack-lg">
          <RequestActionPanel
            allowResubmit={allowResubmit}
            canAct={detail.canAct}
            requestId={detail.request.id}
          />

          <div className="panel stack-md">
            <div>
              <h3>Add comment</h3>
              <p className="muted">Comments and internal notes are modeled separately through visibility rules.</p>
            </div>
            <form action={`/api/requests/${detail.request.id}/comments`} className="form-grid" method="post">
              <label className="form-control">
                <span>Comment</span>
                <textarea name="body" required />
              </label>
              <label className="form-control">
                <span>Visibility</span>
                <select name="visibility">
                  <option value="REQUESTER_VISIBLE">Requester-visible comment</option>
                  {allowInternalNotes ? <option value="INTERNAL">Internal note</option> : null}
                </select>
              </label>
              <button className="secondary-button" type="submit">
                Add Comment
              </button>
            </form>
          </div>

          <div className="panel stack-md">
            <div>
              <h3>Attachments</h3>
              <p className="muted">Local file storage is used here as a teaching stand-in for object storage.</p>
            </div>
            <form
              action={`/api/requests/${detail.request.id}/attachments`}
              className="form-grid"
              encType="multipart/form-data"
              method="post"
            >
              <label className="form-control">
                <span>Upload file</span>
                <input name="file" required type="file" />
              </label>
              <button className="secondary-button" type="submit">
                Upload Attachment
              </button>
            </form>
            <div className="stack-sm">
              {detail.attachments.length ? (
                detail.attachments.map((attachment) => (
                  <Link href={`/api/attachments/${attachment.id}`} key={attachment.id}>
                    {attachment.fileName} • {Math.round(attachment.sizeBytes / 1024)} KB
                  </Link>
                ))
              ) : (
                <div className="empty-card">No attachments uploaded.</div>
              )}
            </div>
          </div>

          {canReassignApprovals(user) && detail.currentAssignment ? (
            <div className="panel stack-md">
              <div>
                <h3>Reassign current approval</h3>
                <p className="muted">
                  Reassignment is intentionally explicit and auditable instead of silently changing assignee data.
                </p>
              </div>
              <form action={`/api/requests/${detail.request.id}/reassign`} className="form-grid" method="post">
                <label className="form-control">
                  <span>New assignee</span>
                  <select name="assigneeId">
                    {detail.availableAssignees.map((candidate) => (
                      <option key={candidate.id} value={candidate.id}>
                        {candidate.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-control">
                  <span>Reason</span>
                  <textarea name="note" placeholder="Explain why the assignment is being moved" />
                </label>
                <button className="secondary-button" type="submit">
                  Reassign
                </button>
              </form>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
