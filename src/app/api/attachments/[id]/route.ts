import { promises as fs } from "node:fs";
import path from "node:path";

import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { readDatabase } from "@/lib/data/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireAuthenticatedApiUser();
  const { id } = await context.params;
  const db = await readDatabase();
  const attachment = db.attachments.find((candidate) => candidate.id === id);

  if (!attachment) {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }

  const requestRecord = db.requests.find((candidate) => candidate.id === attachment.requestId);

  if (!requestRecord) {
    return NextResponse.json({ error: "Parent request not found." }, { status: 404 });
  }

  const canView =
    requestRecord.requesterId === user.id ||
    user.roles.includes("ADMIN") ||
    user.roles.includes("SUPPORT") ||
    db.approvals.some(
      (approval) =>
        approval.requestId === requestRecord.id &&
        (approval.assignedToUserId === user.id || approval.originalAssigneeId === user.id),
    );

  if (!canView) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const absolutePath = path.join(process.cwd(), "uploads", attachment.storedFileName);
  const fileBuffer = await fs.readFile(absolutePath);

  return new NextResponse(fileBuffer, {
    headers: {
      "Content-Type": attachment.contentType,
      "Content-Disposition": `attachment; filename="${attachment.fileName}"`,
    },
  });
}
