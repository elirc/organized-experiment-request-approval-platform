"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  REQUEST_TYPE_DEFINITIONS,
  getRequestTypeDefinition,
} from "@/lib/config/request-types";
import { RequestRecord, RequestTypeKey } from "@/lib/domain/types";

interface RequestFormProps {
  initialRequest?: RequestRecord;
}

export function RequestForm({ initialRequest }: RequestFormProps) {
  const router = useRouter();
  const [requestType, setRequestType] = useState<RequestTypeKey>(
    initialRequest?.requestType ?? "SOFTWARE_ACCESS",
  );
  const [title, setTitle] = useState(
    initialRequest?.title ?? getRequestTypeDefinition(requestType).defaultTitle,
  );
  const [summary, setSummary] = useState(initialRequest?.summary ?? "");
  const [formData, setFormData] = useState<Record<string, string>>(initialRequest?.formData ?? {});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const definition = useMemo(
    () => REQUEST_TYPE_DEFINITIONS[requestType],
    [requestType],
  );

  function updateField(key: string, value: string) {
    setFormData((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function submit(intent: "save_draft" | "submit") {
    setIsSaving(true);
    setError(null);

    const response = await fetch("/api/requests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        requestId: initialRequest?.id,
        requestType,
        title,
        summary,
        formData,
        intent,
      }),
    });

    const payload = (await response.json()) as { error?: string; requestId?: string };

    if (!response.ok || !payload.requestId) {
      setError(payload.error ?? "Unable to save this request.");
      setIsSaving(false);
      return;
    }

    router.push(`/requests/${payload.requestId}`);
    router.refresh();
  }

  return (
    <div className="form-section stack-md">
      <div className="page-header">
        <div>
          <p className="eyebrow form-eyebrow">Request Builder</p>
          <h3>{initialRequest ? "Edit request" : "Create a new request"}</h3>
          <p className="muted">
            Dynamic fields change by request type, while workflow rules stay centralized in the backend services.
          </p>
        </div>
      </div>

      <div className="form-grid">
        <label className="form-control">
          <span>Request type</span>
          <select
            onChange={(event) => {
              const nextType = event.target.value as RequestTypeKey;
              setRequestType(nextType);
              if (!initialRequest) {
                setTitle(getRequestTypeDefinition(nextType).defaultTitle);
              }
            }}
            value={requestType}
          >
            {Object.values(REQUEST_TYPE_DEFINITIONS).map((requestTypeDefinition) => (
              <option key={requestTypeDefinition.key} value={requestTypeDefinition.key}>
                {requestTypeDefinition.label}
              </option>
            ))}
          </select>
        </label>

        <div className="field-grid two-col">
          <label className="form-control">
            <span>Title</span>
            <input onChange={(event) => setTitle(event.target.value)} value={title} />
          </label>

          <label className="form-control">
            <span>Summary</span>
            <input
              onChange={(event) => setSummary(event.target.value)}
              placeholder="Short operational summary for triage and list views"
              value={summary}
            />
          </label>
        </div>

        {definition.fields.map((field) => (
          <label className="form-control" key={field.key}>
            <span>
              {field.label}
              {field.required ? " *" : ""}
            </span>
            {field.type === "textarea" ? (
              <textarea
                onChange={(event) => updateField(field.key, event.target.value)}
                placeholder={field.placeholder}
                value={formData[field.key] ?? ""}
              />
            ) : field.type === "select" ? (
              <select
                onChange={(event) => updateField(field.key, event.target.value)}
                value={formData[field.key] ?? ""}
              >
                <option value="">Select an option</option>
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                onChange={(event) => updateField(field.key, event.target.value)}
                placeholder={field.placeholder}
                type={field.type}
                value={formData[field.key] ?? ""}
              />
            )}
            {field.description ? <span className="muted small-label">{field.description}</span> : null}
          </label>
        ))}
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      <div className="form-actions">
        <button
          className="secondary-button"
          disabled={isSaving}
          onClick={() => submit("save_draft")}
          type="button"
        >
          Save Draft
        </button>
        <button
          className="primary-button"
          disabled={isSaving}
          onClick={() => submit("submit")}
          type="button"
        >
          {isSaving ? "Working..." : initialRequest ? "Save & Submit" : "Submit Request"}
        </button>
      </div>
    </div>
  );
}

