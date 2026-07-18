import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { actOnRequest } from "@/lib/services/request-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuthenticatedApiUser();
    const { id } = await context.params;
    const payload = (await request.json()) as {
      action: "approve" | "reject" | "request_changes" | "resubmit";
      comment?: string;
    };

    await actOnRequest(user, {
      requestId: id,
      action: payload.action,
      comment: payload.comment,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update request." },
      { status: 400 },
    );
  }
}
