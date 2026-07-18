import Link from "next/link";

import { RequestListItem } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils/format";
import { SlaBadge } from "@/components/sla-badge";
import { StatusBadge } from "@/components/status-badge";

export function RequestTable({ items }: { items: RequestListItem[] }) {
  if (!items.length) {
    return <div className="empty-card">No requests match the current filters.</div>;
  }

  return (
    <div className="table-card">
      <table className="table">
        <thead>
          <tr>
            <th>Request</th>
            <th>Requester</th>
            <th>Status</th>
            <th>Current Owner</th>
            <th>Updated</th>
            <th>SLA</th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ request, requester, currentOwner, overdue }) => (
            <tr key={request.id}>
              <td>
                <div className="stack-sm">
                  <Link href={`/requests/${request.id}`}>
                    <strong>{request.requestNumber}</strong>
                  </Link>
                  <span>{request.title}</span>
                  <span className="muted small-label">{request.summary}</span>
                </div>
              </td>
              <td>
                <div className="stack-sm">
                  <span>{requester.name}</span>
                  <span className="muted small-label">{requester.department}</span>
                </div>
              </td>
              <td>
                <StatusBadge status={request.status} />
              </td>
              <td>{currentOwner?.name ?? "Requester"}</td>
              <td>{formatDateTime(request.updatedAt)}</td>
              <td>
                <SlaBadge dueAt={request.dueAt} overdue={overdue} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

