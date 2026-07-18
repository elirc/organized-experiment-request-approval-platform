import { AuditEvent, MockDatabase, NotificationRecord } from "@/lib/domain/types";
import { createId } from "@/lib/utils/ids";

export function appendAuditEvent(
  db: MockDatabase,
  input: Omit<AuditEvent, "id" | "createdAt">,
): void {
  db.auditEvents.unshift({
    id: createId("audit"),
    createdAt: new Date().toISOString(),
    ...input,
  });
}

export function createNotification(
  db: MockDatabase,
  input: Omit<NotificationRecord, "id" | "createdAt">,
): void {
  db.notifications.unshift({
    id: createId("notification"),
    createdAt: new Date().toISOString(),
    ...input,
  });
}

