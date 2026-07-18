import { redirect } from "next/navigation";

import { RolePill } from "@/components/role-pill";
import { getCurrentUser } from "@/lib/auth/session";
import { readDatabase } from "@/lib/data/store";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect("/dashboard");
  }

  const db = await readDatabase();

  return (
    <div className="login-page">
      <div className="login-grid">
        <section className="login-card stack-lg">
          <div className="stack-md">
            <p className="eyebrow form-eyebrow">Learning-first enterprise app</p>
            <h1 className="page-title">Request & Approval Platform</h1>
            <p className="muted">
              This build intentionally uses a demo-user sign-in flow so the architecture stays focused on workflows, permissions, auditability, and maintainability instead of external identity setup.
            </p>
          </div>

          <div className="stack-md">
            <h3>What to notice while studying</h3>
            <div className="stack-sm">
              <p>The app is server-first, but uses targeted client components for rich forms and actions.</p>
              <p>Workflow rules are configuration-driven and separate from request runtime state.</p>
              <p>Permissions are role-aware and request-context-aware instead of living in page components.</p>
            </div>
          </div>
        </section>

        <section className="login-card stack-md">
          <div>
            <p className="eyebrow form-eyebrow">Demo identities</p>
            <h2>Choose a role to enter the platform</h2>
          </div>
          <div className="demo-user-list">
            {db.users.map((user) => (
              <form action="/api/auth/login" className="demo-user-card" key={user.id} method="post">
                <div className="stack-sm">
                  <strong>{user.name}</strong>
                  <span className="muted">{user.title}</span>
                  <span className="muted small-label">{user.department}</span>
                  <div className="role-list">
                    {user.roles.map((role) => (
                      <RolePill key={role} role={role} />
                    ))}
                  </div>
                </div>
                <div className="stack-sm">
                  <input name="userId" type="hidden" value={user.id} />
                  <button className="primary-button" type="submit">
                    Sign in
                  </button>
                </div>
              </form>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

