export function SlaBadge({ overdue, dueAt }: { overdue: boolean; dueAt?: string }) {
  if (!dueAt) {
    return <span className="sla-badge">No SLA</span>;
  }

  return (
    <span className={`sla-badge ${overdue ? "sla-overdue" : "sla-on-track"}`}>
      {overdue ? "Overdue" : "On Track"}
    </span>
  );
}

