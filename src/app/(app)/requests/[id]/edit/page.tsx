import { notFound } from "next/navigation";

import { RequestForm } from "@/components/request-form";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getRequestDetail } from "@/lib/services/request-service";

export default async function EditRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuthenticatedUser();
  const detail = await getRequestDetail(id, user);

  if (!detail.canEdit) {
    notFound();
  }

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">{detail.request.requestNumber}</p>
          <h1 className="page-title">Edit request</h1>
          <p className="muted">Only draft and changes-requested items can be edited by the requester.</p>
        </div>
      </section>
      <RequestForm initialRequest={detail.request} />
    </div>
  );
}

