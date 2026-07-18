import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { saveRequest } from "@/lib/services/request-service";

export async function POST(request: Request) {
  try {
    const user = await requireAuthenticatedApiUser();
    const payload = (await request.json()) as Parameters<typeof saveRequest>[1];
    const result = await saveRequest(user, payload);

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to save request." },
      { status: 400 },
    );
  }
}
