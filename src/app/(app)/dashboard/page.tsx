import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDashboardData } from "@/lib/services/dashboard-service";
import { formatDateTime } from "@/lib/utils/format";

export default async function DashboardPage() {
  const user = await requireAuthenticatedUser();
  const data = await getDashboardData(user);

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Dashboard</p>
          <h1 className="page-title">Operational snapshot</h1>
          <p className="muted">
            Review request health, approvals waiting on you, and recent workflow movement.
          </p>
        </div>
        <Link className="primary-button" href="/requests/new">
          Create Request
        </Link>
      </section>

      <section className="card-grid">
        <article className="metric-card">
          <p className="muted">Visible requests</p>
          <p className="metric-value">{data.totalVisibleRequests}</p>
        </article>
        <article className="metric-card">
          <p className="muted">Drafts</p>
          <p className="metric-value">{data.draftCount}</p>
        </article>
        <article className="metric-card">
          <p className="muted">In review</p>
          <p className="metric-value">{data.inReviewCount}</p>
        </article>
        <article className="metric-card">
          <p className="muted">Overdue</p>
          <p className="metric-value">{data.overdueCount}</p>
        </article>
      </section>

      <section className="detail-grid">
        <div className="panel stack-md">
          <div className="page-header">
            <div>
              <h3>My pending approvals</h3>
              <p className="muted">Concrete runtime assignments are what make approval ownership visible.</p>
            </div>
          </div>
          {data.myPendingApprovals.length ? (
            <div className="stack-md">
              {data.myPendingApprovals.map((item) =>
                item?.request ? (
                  <Link className="card" href={`/requests/${item.request.id}`} key={item.approval.id}>
                    <div className="page-header">
                      <div>
                        <strong>{item.request.requestNumber}</strong>
                        <p>{item.request.title}</p>
                      </div>
                      <StatusBadge status={item.request.status} />
                    </div>
                    <p className="muted small-label">
                      Requester: {item.requester?.name ?? "Unknown"} • Step: {item.approval.stepName}
                    </p>
                  </Link>
                ) : null,
              )}
            </div>
          ) : (
            <div className="empty-card">No approvals are currently assigned to you.</div>
          )}
        </div>

        <div className="panel stack-md">
          <div>
            <h3>Recent notifications</h3>
            <p className="muted">Notifications are mocked but still persisted as first-class records.</p>
          </div>
          {data.notifications.length ? (
            <div className="stack-md">
              {data.notifications.map((notification) => (
                <Link className="card" href={notification.link} key={notification.id}>
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                  <span className="muted small-label">{formatDateTime(notification.createdAt)}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-card">No notifications yet.</div>
          )}
        </div>
      </section>

      <section className="panel stack-md">
        <div>
          <h3>Recently touched requests</h3>
          <p className="muted">This list shows how request state and current assignment work together.</p>
        </div>
        <div className="stack-md">
          {data.recentRequests.map(({ request, currentAssignment }) => (
            <Link className="card" href={`/requests/${request.id}`} key={request.id}>
              <div className="page-header">
                <div>
                  <strong>
                    {request.requestNumber} • {request.title}
                  </strong>
                  <p className="muted">{request.summary}</p>
                </div>
                <StatusBadge status={request.status} />
              </div>
              <p className="muted small-label">
                Current step: {currentAssignment?.stepName ?? "Completed"} • Updated {formatDateTime(request.updatedAt)}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

