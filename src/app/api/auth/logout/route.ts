import { NextResponse } from "next/server";

import { clearLoginCookie, getCurrentUser } from "@/lib/auth/session";
import { updateDatabase } from "@/lib/data/store";
import { appendAuditEvent } from "@/lib/services/activity-service";

export async function POST(request: Request) {
  const user = await getCurrentUser();

  if (user) {
    await updateDatabase(async (db) => {
      appendAuditEvent(db, {
        entityType: "AUTH",
        entityId: "session",
        action: "DEMO_LOGOUT",
        actorId: user.id,
        metadata: { userId: user.id },
      });
    });
  }

  const response = NextResponse.redirect(new URL("/login", request.url));
  return clearLoginCookie(response);
}

