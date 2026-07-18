import { canViewRequest } from "@/lib/auth/policy";
import { readDatabase } from "@/lib/data/store";
import { User } from "@/lib/domain/types";
import { isPastDue } from "@/lib/utils/format";

function toCsv(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
        .join(","),
    )
    .join("\n");
}

export async function getReportingData(user: User) {
  const db = await readDatabase();
  const visibleRequests = db.requests.filter((request) => canViewRequest(user, request, db));

  return {
    totalsByStatus: Object.fromEntries(
      ["DRAFT", "IN_REVIEW", "APPROVED", "REJECTED", "CHANGES_REQUESTED"].map((status) => [
        status,
        visibleRequests.filter((request) => request.status === status).length,
      ]),
    ),
    totalsByType: Object.fromEntries(
      ["SOFTWARE_ACCESS", "PURCHASE", "ONBOARDING", "POLICY_EXCEPTION"].map((type) => [
        type,
        visibleRequests.filter((request) => request.requestType === type).length,
      ]),
    ),
    overdueRequests: visibleRequests.filter(
      (request) => request.status === "IN_REVIEW" && isPastDue(request.dueAt),
    ),
  };
}

export async function buildRequestExportCsv(user: User): Promise<string> {
  const db = await readDatabase();
  const visibleRequests = db.requests.filter((request) => canViewRequest(user, request, db));

  const rows = [
    ["Request Number", "Title", "Type", "Status", "Requester", "Submitted At", "Due At"],
    ...visibleRequests.map((request) => [
      request.requestNumber,
      request.title,
      request.requestType,
      request.status,
      db.users.find((candidate) => candidate.id === request.requesterId)?.name ?? "Unknown",
      request.submittedAt ?? "",
      request.dueAt ?? "",
    ]),
  ];

  return toCsv(rows);
}

