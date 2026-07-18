import { promises as fs } from "node:fs";
import path from "node:path";

import { NextResponse } from "next/server";

import { requireAuthenticatedApiUser } from "@/lib/auth/session";
import { attachFileMetadata } from "@/lib/services/request-service";

function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[^a-zA-Z0-9.\-_]/g, "_");
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireAuthenticatedApiUser();
  const { id } = await context.params;
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File) || !file.size) {
    return NextResponse.redirect(new URL(`/requests/${id}`, request.url));
  }

  const uploadsDirectory = path.join(process.cwd(), "uploads", id);
  await fs.mkdir(uploadsDirectory, { recursive: true });

  const safeFileName = sanitizeFileName(file.name);
  const storedFileName = `${crypto.randomUUID()}-${safeFileName}`;
  const filePath = path.join(uploadsDirectory, storedFileName);
  const fileBuffer = Buffer.from(await file.arrayBuffer());

  await fs.writeFile(filePath, fileBuffer);
  await attachFileMetadata(
    user,
    id,
    file.name,
    path.join(id, storedFileName),
    file.type || "application/octet-stream",
    file.size,
  );

  return NextResponse.redirect(new URL(`/requests/${id}`, request.url));
}
