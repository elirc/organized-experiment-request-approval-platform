import { requireAuthenticatedUser } from "@/lib/auth/session";
import { getDelegationData } from "@/lib/services/admin-service";
import { formatDate, formatDateTime } from "@/lib/utils/format";

export default async function DelegationsPage() {
  const user = await requireAuthenticatedUser();
  const data = await getDelegationData(user);

  return (
    <div className="page-stack">
      <section className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Admin</p>
          <h1 className="page-title">Delegations</h1>
          <p className="muted">
            Delegation rules affect assignee resolution at runtime, which is why they are modeled separately from workflow definitions.
          </p>
        </div>
      </section>

      <section className="form-section">
        <form action="/api/admin/delegations" className="form-grid" method="post">
          <div className="field-grid two-col">
            <label className="form-control">
              <span>Delegator</span>
              <select name="delegatorId">
                {data.users.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-control">
              <span>Delegate</span>
              <select name="delegateId">
                {data.users.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-control">
              <span>Start date</span>
              <input name="startDate" required type="date" />
            </label>
            <label className="form-control">
              <span>End date</span>
              <input name="endDate" required type="date" />
            </label>
          </div>
          <label className="form-control">
            <span>Reason</span>
            <textarea name="reason" required />
          </label>
          <button className="primary-button" type="submit">
            Create Delegation
          </button>
        </form>
      </section>

      <section className="table-card">
        <table className="table">
          <thead>
            <tr>
              <th>Delegator</th>
              <th>Delegate</th>
              <th>Window</th>
              <th>Reason</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {data.delegations.map((delegation) => {
              const delegator = data.users.find((candidate) => candidate.id === delegation.delegatorId);
              const delegate = data.users.find((candidate) => candidate.id === delegation.delegateId);

              return (
                <tr key={delegation.id}>
                  <td>{delegator?.name ?? delegation.delegatorId}</td>
                  <td>{delegate?.name ?? delegation.delegateId}</td>
                  <td>
                    {formatDate(delegation.startDate)} to {formatDate(delegation.endDate)}
                  </td>
                  <td>{delegation.reason}</td>
                  <td>{formatDateTime(delegation.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}

