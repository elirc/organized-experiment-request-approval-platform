import { RequestForm } from "@/components/request-form";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export default async function NewRequestPage() {
  await requireAuthenticatedUser();

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Request Intake</p>
          <h1 className="page-title">Create Request</h1>
          <p className="muted">
            Request-type fields are flexible, but the workflow and audit architecture stay consistent underneath them.
          </p>
        </div>
      </section>
      <RequestForm />
    </div>
  );
}

