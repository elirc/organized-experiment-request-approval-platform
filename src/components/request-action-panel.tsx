"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface RequestActionPanelProps {
  requestId: string;
  allowResubmit: boolean;
  canAct: boolean;
}

export function RequestActionPanel({
  requestId,
  allowResubmit,
  canAct,
}: RequestActionPanelProps) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  async function submitAction(action: "approve" | "reject" | "request_changes" | "resubmit") {
    setBusyAction(action);
    setError(null);

    const response = await fetch(`/api/requests/${requestId}/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action, comment }),
    });

    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setError(payload.error ?? "Unable to complete this action.");
      setBusyAction(null);
      return;
    }

    setComment("");
    router.refresh();
    setBusyAction(null);
  }

  if (!canAct && !allowResubmit) {
    return null;
  }

  return (
    <div className="panel stack-md">
      <div>
        <h3>Workflow Actions</h3>
        <p className="muted">
          Actions route through the service layer so permission, status transitions, audit events, and notifications stay consistent.
        </p>
      </div>

      <label className="form-control">
        <span>Decision note</span>
        <textarea
          onChange={(event) => setComment(event.target.value)}
          placeholder="Add approval context, rejection rationale, or requested changes"
          value={comment}
        />
      </label>

      {error ? <div className="error-banner">{error}</div> : null}

      <div className="form-actions">
        {allowResubmit ? (
          <button
            className="primary-button"
            disabled={Boolean(busyAction)}
            onClick={() => submitAction("resubmit")}
            type="button"
          >
            {busyAction === "resubmit" ? "Resubmitting..." : "Resubmit"}
          </button>
        ) : null}
        {canAct ? (
          <>
            <button
              className="primary-button"
              disabled={Boolean(busyAction)}
              onClick={() => submitAction("approve")}
              type="button"
            >
              {busyAction === "approve" ? "Approving..." : "Approve"}
            </button>
            <button
              className="secondary-button"
              disabled={Boolean(busyAction)}
              onClick={() => submitAction("request_changes")}
              type="button"
            >
              {busyAction === "request_changes" ? "Sending..." : "Request Changes"}
            </button>
            <button
              className="danger-button"
              disabled={Boolean(busyAction)}
              onClick={() => submitAction("reject")}
              type="button"
            >
              {busyAction === "reject" ? "Rejecting..." : "Reject"}
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

