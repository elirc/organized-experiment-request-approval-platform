import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { buildRequestExportCsv } from "@/lib/services/reporting-service";

export async function GET() {
  const user = await requireAuthenticatedApiUser();
  const csv = await buildRequestExportCsv(user);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="request-report.csv"',
    },
  });
}
