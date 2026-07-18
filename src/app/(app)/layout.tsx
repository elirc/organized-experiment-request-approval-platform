import { ReactNode } from "react";

import { AppShell } from "@/components/app-shell";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { readDatabase } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export default async function ApplicationLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAuthenticatedUser();
  const db = await readDatabase();
  const unreadNotifications = db.notifications.filter(
    (notification) => notification.userId === user.id && !notification.readAt,
  ).length;

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      {children}
    </AppShell>
  );
}

