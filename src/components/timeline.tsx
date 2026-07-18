import { TimelineItem } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/utils/format";

export function Timeline({ items }: { items: TimelineItem[] }) {
  if (!items.length) {
    return <div className="empty-card">No timeline activity yet.</div>;
  }

  return (
    <div className="timeline-list">
      {items.map((item) => (
        <article className="timeline-item" key={item.id}>
          <div className="timeline-marker" />
          <div className="timeline-content">
            <div className="timeline-header">
              <div>
                <h4>{item.title}</h4>
                <p className="muted">
                  {item.actorName} • {formatDateTime(item.createdAt)}
                </p>
              </div>
              {item.visibilityLabel ? <span className="inline-label">{item.visibilityLabel}</span> : null}
            </div>
            <p>{item.body || "No additional details captured."}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

