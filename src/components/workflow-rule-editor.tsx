"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { ROLE_LABELS } from "@/lib/config/request-types";
import { UserRole, WorkflowRule } from "@/lib/domain/types";

interface WorkflowRuleEditorProps {
  rules: WorkflowRule[];
}

const ROLE_OPTIONS: UserRole[] = [
  "MANAGER",
  "FINANCE",
  "IT",
  "COMPLIANCE",
  "SUPPORT",
  "ADMIN",
];

export function WorkflowRuleEditor({ rules }: WorkflowRuleEditorProps) {
  const router = useRouter();
  const [editableRules, setEditableRules] = useState(rules);
  const [savingRuleId, setSavingRuleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveRule(rule: WorkflowRule) {
    setSavingRuleId(rule.id);
    setError(null);

    const response = await fetch(`/api/admin/workflow-rules/${rule.id}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(rule),
    });

    const payload = (await response.json()) as { error?: string };

    if (!response.ok) {
      setError(payload.error ?? "Unable to save workflow rule.");
      setSavingRuleId(null);
      return;
    }

    router.refresh();
    setSavingRuleId(null);
  }

  function updateRule(ruleId: string, updater: (rule: WorkflowRule) => WorkflowRule) {
    setEditableRules((current) =>
      current.map((rule) => (rule.id === ruleId ? updater(rule) : rule)),
    );
  }

  return (
    <div className="stack-lg">
      {error ? <div className="error-banner">{error}</div> : null}
      {editableRules.map((rule) => (
        <div className="form-section stack-md" key={rule.id}>
          <div className="page-header">
            <div>
              <p className="eyebrow form-eyebrow">{rule.requestType}</p>
              <h3>{rule.name}</h3>
              <p className="muted">Version {rule.version}</p>
            </div>
            <button
              className="primary-button"
              disabled={savingRuleId === rule.id}
              onClick={() => saveRule(rule)}
              type="button"
            >
              {savingRuleId === rule.id ? "Saving..." : "Save Rule"}
            </button>
          </div>

          <div className="field-grid two-col">
            <label className="form-control">
              <span>Rule name</span>
              <input
                onChange={(event) =>
                  updateRule(rule.id, (current) => ({ ...current, name: event.target.value }))
                }
                value={rule.name}
              />
            </label>
            <label className="form-control">
              <span>SLA hours</span>
              <input
                min="1"
                onChange={(event) =>
                  updateRule(rule.id, (current) => ({
                    ...current,
                    slaHours: Number(event.target.value || 0),
                  }))
                }
                type="number"
                value={rule.slaHours}
              />
            </label>
          </div>

          <label className="form-control">
            <span>Description</span>
            <textarea
              onChange={(event) =>
                updateRule(rule.id, (current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              value={rule.description}
            />
          </label>

          <div className="stack-md">
            {rule.steps.map((step) => (
              <div className="field-grid two-col" key={step.id}>
                <label className="form-control">
                  <span>Step name</span>
                  <input
                    onChange={(event) =>
                      updateRule(rule.id, (current) => ({
                        ...current,
                        steps: current.steps.map((candidate) =>
                          candidate.id === step.id
                            ? { ...candidate, name: event.target.value }
                            : candidate,
                        ),
                      }))
                    }
                    value={step.name}
                  />
                </label>
                <label className="form-control">
                  <span>Role</span>
                  <select
                    onChange={(event) =>
                      updateRule(rule.id, (current) => ({
                        ...current,
                        steps: current.steps.map((candidate) =>
                          candidate.id === step.id
                            ? { ...candidate, role: event.target.value as UserRole }
                            : candidate,
                        ),
                      }))
                    }
                    value={step.role}
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-control">
                  <span>Assignee source</span>
                  <select
                    onChange={(event) =>
                      updateRule(rule.id, (current) => ({
                        ...current,
                        steps: current.steps.map((candidate) =>
                          candidate.id === step.id
                            ? {
                                ...candidate,
                                assigneeSource: event.target.value as
                                  | "REQUESTER_MANAGER"
                                  | "ROLE_POOL",
                              }
                            : candidate,
                        ),
                      }))
                    }
                    value={step.assigneeSource}
                  >
                    <option value="REQUESTER_MANAGER">Requester manager</option>
                    <option value="ROLE_POOL">Role pool</option>
                  </select>
                </label>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

