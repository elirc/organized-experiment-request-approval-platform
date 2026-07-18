import Link from "next/link";
import { ReactNode } from "react";

import { hasAnyRole } from "@/lib/auth/policy";
import { ROLE_LABELS } from "@/lib/config/request-types";
import { User, UserRole } from "@/lib/domain/types";

interface AppShellProps {
  user: User;
  unreadNotifications: number;
  children: ReactNode;
}

export function AppShell({ user, unreadNotifications, children }: AppShellProps) {
  const adminVisible = hasAnyRole(user, ["ADMIN", "SUPPORT", "COMPLIANCE"]);
  const primaryRoles = user.roles.filter((role): role is UserRole => role !== "EMPLOYEE");
  const displayRoles: UserRole[] = primaryRoles.length ? primaryRoles : ["EMPLOYEE"];

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <p className="eyebrow">Internal Platform</p>
          <h1>Request & Approval</h1>
          <p className="muted">Enterprise workflow studio for requests, routing, and governance.</p>
        </div>

        <nav className="sidebar-nav">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/requests">Requests</Link>
          <Link href="/requests/new">Create Request</Link>
          <Link href="/notifications">
            Notifications
            {unreadNotifications > 0 ? <span className="nav-badge">{unreadNotifications}</span> : null}
          </Link>
          <Link href="/reports">Reports</Link>
          {adminVisible ? <Link href="/admin/workflow-rules">Workflow Rules</Link> : null}
          {adminVisible ? <Link href="/admin/delegations">Delegations</Link> : null}
          {adminVisible ? <Link href="/admin/audit">Audit Log</Link> : null}
        </nav>

        <div className="sidebar-footer">
          <p className="muted small-label">Signed in as</p>
          <p className="user-name">{user.name}</p>
          <p className="muted">{user.title}</p>
          <div className="role-list">
            {displayRoles.map((role) => (
              <span className="role-pill" key={role}>
                {ROLE_LABELS[role]}
              </span>
            ))}
          </div>
        </div>
      </aside>

      <div className="main-shell">
        <header className="topbar">
          <div>
            <p className="eyebrow">Workflow workspace</p>
            <h2>Operational command center</h2>
          </div>
          <div className="topbar-actions">
            <div className="role-chip-group">
              {displayRoles.length ? (
                displayRoles.map((role) => (
                  <span className="role-chip" key={role}>
                    {ROLE_LABELS[role]}
                  </span>
                ))
              ) : null}
            </div>
            <form action="/api/auth/logout" method="post">
              <button className="secondary-button" type="submit">
                Sign out
              </button>
            </form>
          </div>
        </header>
        <main className="page-shell">{children}</main>
      </div>
    </div>
  );
}
