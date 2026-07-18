import { WorkflowRuleEditor } from "@/components/workflow-rule-editor";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getWorkflowRules } from "@/lib/services/admin-service";

export default async function WorkflowRulesPage() {
  const user = await requireAuthenticatedUser();
  const rules = await getWorkflowRules(user);

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Admin</p>
          <h1 className="page-title">Workflow Rules</h1>
          <p className="muted">
            Configuration lives separately from request execution so admins can evolve routing without rewriting request history.
          </p>
        </div>
      </section>
      <WorkflowRuleEditor rules={rules} />
    </div>
  );
}

