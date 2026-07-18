import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getAuditData } from "@/lib/services/admin-service";
import { formatDateTime } from "@/lib/utils/format";

export default async function AuditPage() {
  const user = await requireAuthenticatedUser();
  const data = await getAuditData(user);

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Admin</p>
          <h1 className="page-title">Audit Log</h1>
          <p className="muted">
            Audit history is append-only and separate from comments so reviewers can distinguish business history from human discussion.
          </p>
        </div>
      </section>
      <section className="table-card">
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Actor</th>
              <th>Entity</th>
              <th>Action</th>
              <th>Metadata</th>
            </tr>
          </thead>
          <tbody>
            {data.events.map((event) => (
              <tr key={event.id}>
                <td>{formatDateTime(event.createdAt)}</td>
                <td>{data.users.find((userItem) => userItem.id === event.actorId)?.name ?? event.actorId}</td>
                <td>
                  {event.entityType} • {event.entityId}
                </td>
                <td>{event.action}</td>
                <td>
                  {Object.entries(event.metadata)
                    .map(([key, value]) => `${key}: ${value}`)
                    .join(" • ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

