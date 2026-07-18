import Link from "next/link";

import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getReportingData } from "@/lib/services/reporting-service";
import { formatDateTime } from "@/lib/utils/format";

export default async function ReportsPage() {
  const user = await requireAuthenticatedUser();
  const data = await getReportingData(user);

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Reporting</p>
          <h1 className="page-title">Operational reports</h1>
          <p className="muted">
            Reports reuse the same request visibility rules as the main product so access stays consistent.
          </p>
        </div>
        <Link className="primary-button" href="/api/reports/export">
          Export CSV
        </Link>
      </section>

      <section className="card-grid">
        {Object.entries(data.totalsByStatus).map(([status, count]) => (
          <article className="metric-card" key={status}>
            <p className="muted">{status}</p>
            <p className="metric-value">{count}</p>
          </article>
        ))}
      </section>

      <section className="panel stack-md">
        <div>
          <h3>Overdue requests</h3>
          <p className="muted">
            SLA tracking depends on stable due-date handling in the request model and current workflow status.
          </p>
        </div>
        {data.overdueRequests.length ? (
          <div className="stack-md">
            {data.overdueRequests.map((request) => (
              <Link className="card" href={`/requests/${request.id}`} key={request.id}>
                <strong>
                  {request.requestNumber} • {request.title}
                </strong>
                <p className="muted">Due {formatDateTime(request.dueAt)}</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-card">No overdue requests right now.</div>
        )}
      </section>
    </div>
  );
}

