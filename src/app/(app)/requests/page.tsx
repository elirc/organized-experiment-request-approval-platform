import Link from "next/link";

import { RequestTable } from "@/components/request-table";
import { REQUEST_STATUSES, REQUEST_TYPE_DEFINITIONS } from "@/lib/config/request-types";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { listRequests } from "@/lib/services/request-service";

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireAuthenticatedUser();
  const resolvedSearchParams = await searchParams;
  const filters = {
    q: typeof resolvedSearchParams.q === "string" ? resolvedSearchParams.q : undefined,
    status:
      typeof resolvedSearchParams.status === "string" ? resolvedSearchParams.status : undefined,
    requestType:
      typeof resolvedSearchParams.requestType === "string"
        ? resolvedSearchParams.requestType
        : undefined,
    owner:
      typeof resolvedSearchParams.owner === "string"
        ? (resolvedSearchParams.owner as "mine" | "all")
        : undefined,
    assignment:
      typeof resolvedSearchParams.assignment === "string"
        ? (resolvedSearchParams.assignment as "mine" | "all")
        : undefined,
  };
  const items = await listRequests(user, filters);

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Request Queue</p>
          <h1 className="page-title">Requests</h1>
          <p className="muted">
            List pages use URL-based filter state so support and approver views stay shareable and reviewable.
          </p>
        </div>
        <Link className="primary-button" href="/requests/new">
          New Request
        </Link>
      </section>

      <section className="form-section">
        <form className="form-grid" method="get">
          <div className="field-grid two-col">
            <label className="form-control">
              <span>Search</span>
              <input defaultValue={filters.q} name="q" placeholder="Request number, title, or summary" />
            </label>
            <label className="form-control">
              <span>Status</span>
              <select defaultValue={filters.status ?? "ALL"} name="status">
                <option value="ALL">All statuses</option>
                {REQUEST_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-control">
              <span>Request type</span>
              <select defaultValue={filters.requestType ?? "ALL"} name="requestType">
                <option value="ALL">All types</option>
                {Object.values(REQUEST_TYPE_DEFINITIONS).map((type) => (
                  <option key={type.key} value={type.key}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-control">
              <span>Ownership</span>
              <select defaultValue={filters.owner ?? "all"} name="owner">
                <option value="all">All visible</option>
                <option value="mine">Requested by me</option>
              </select>
            </label>
            <label className="form-control">
              <span>Assignment</span>
              <select defaultValue={filters.assignment ?? "all"} name="assignment">
                <option value="all">Any assignment</option>
                <option value="mine">Assigned to me</option>
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button className="secondary-button" type="submit">
              Apply Filters
            </button>
          </div>
        </form>
      </section>

      <RequestTable items={items} />
    </div>
  );
}

