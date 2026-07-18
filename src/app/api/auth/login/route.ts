import { NextResponse } from "next/server";

import { applyLoginCookie } from "@/lib/auth/session";
import { readDatabase, updateDatabase } from "@/lib/data/store";
import { appendAuditEvent } from "@/lib/services/activity-service";

export async function POST(request: Request) {
  const formData = await request.formData();
  const userId = String(formData.get("userId") ?? "");
  const db = await readDatabase();
  const user = db.users.find((candidate) => candidate.id === userId);

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  await updateDatabase(async (workingDb) => {
    appendAuditEvent(workingDb, {
      entityType: "AUTH",
      entityId: "session",
      action: "DEMO_LOGIN",
      actorId: user.id,
      metadata: { userId: user.id },
    });
  });

  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  return applyLoginCookie(response, user.id);
}

