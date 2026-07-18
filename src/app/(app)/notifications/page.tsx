import Link from "next/link";

import { requireAuthenticatedUser } from "@/lib/auth/session";
import { readDatabase } from "@/lib/data/store";
import { formatDateTime } from "@/lib/utils/format";

export default async function NotificationsPage() {
  const user = await requireAuthenticatedUser();
  const db = await readDatabase();
  const notifications = db.notifications
    .filter((notification) => notification.userId === user.id)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Notifications</p>
          <h1 className="page-title">In-app notifications</h1>
          <p className="muted">
            This is a mocked notification center, but it still models delivery as a persisted side effect.
          </p>
        </div>
      </section>

      <section className="stack-md">
        {notifications.length ? (
          notifications.map((notification) => (
            <Link className="card" href={notification.link} key={notification.id}>
              <div className="page-header">
                <div>
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                </div>
                {!notification.readAt ? <span className="inline-label">Unread</span> : null}
              </div>
              <span className="muted small-label">{formatDateTime(notification.createdAt)}</span>
            </Link>
          ))
        ) : (
          <div className="empty-card">No notifications for this user.</div>
        )}
      </section>
    </div>
  );
}

