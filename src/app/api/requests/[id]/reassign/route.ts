import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { reassignCurrentApproval } from "@/lib/services/request-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireAuthenticatedApiUser();
  const { id } = await context.params;
  const formData = await request.formData();
  const assigneeId = String(formData.get("assigneeId") ?? "");
  const note = String(formData.get("note") ?? "");

  try {
    await reassignCurrentApproval(user, id, assigneeId, note);
  } finally {
    return NextResponse.redirect(new URL(`/requests/${id}`, request.url));
  }
}
