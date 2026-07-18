import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { updateWorkflowRule } from "@/lib/services/admin-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuthenticatedApiUser();
    const payload = await request.json();
    const { id } = await context.params;

    await updateWorkflowRule(user, {
      ...payload,
      id,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to update workflow rule." },
      { status: 400 },
    );
  }
}
