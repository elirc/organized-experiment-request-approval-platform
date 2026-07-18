import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { createDelegation } from "@/lib/services/admin-service";

export async function POST(request: Request) {
  const user = await requireAuthenticatedApiUser();
  const formData = await request.formData();

  await createDelegation(user, {
    delegatorId: String(formData.get("delegatorId") ?? ""),
    delegateId: String(formData.get("delegateId") ?? ""),
    startDate: String(formData.get("startDate") ?? ""),
    endDate: String(formData.get("endDate") ?? ""),
    reason: String(formData.get("reason") ?? ""),
  });

  return NextResponse.redirect(new URL("/admin/delegations", request.url));
}
