import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { addComment } from "@/lib/services/request-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireAuthenticatedApiUser();
  const { id } = await context.params;
  const formData = await request.formData();
  const body = String(formData.get("body") ?? "");
  const visibility = String(formData.get("visibility") ?? "REQUESTER_VISIBLE") as
    | "REQUESTER_VISIBLE"
    | "INTERNAL";

  try {
    await addComment(user, id, body, visibility);
    return NextResponse.redirect(new URL(`/requests/${id}`, request.url));
  } catch {
    return NextResponse.redirect(new URL(`/requests/${id}`, request.url));
  }
}
