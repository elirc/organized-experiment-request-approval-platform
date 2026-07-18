import { STATUS_LABELS } from "@/lib/config/request-types";
import { RequestStatus } from "@/lib/domain/types";

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}>{STATUS_LABELS[status]}</span>;
}

