"use client";

import { useActionState } from "react";

import { createControl, type FormState } from "@/app/actions/risks";
import { CONTROL_STATUSES, CONTROL_TYPES } from "@/lib/constants";

export function ControlForm({ riskId }: { riskId: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createControl, null);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="riskId" value={riskId} />

      {state?.error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {state.error}
        </div>
      ) : null}

      <div>
        <label htmlFor="control-name" className="label">
          Nom du contrôle *
        </label>
        <input
          id="control-name"
          name="name"
          required
          className="input"
          placeholder="Ex. Authentification multifacteur"
        />
      </div>

      <div>
        <label htmlFor="control-description" className="label">
          Description
        </label>
        <textarea id="control-description" name="description" rows={2} className="input" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="control-type" className="label">
            Type
          </label>
          <select id="control-type" name="type" defaultValue="PREVENTIF" className="input">
            {CONTROL_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="control-status" className="label">
            Statut
          </label>
          <select id="control-status" name="status" defaultValue="A_DEFINIR" className="input">
            {CONTROL_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button type="submit" disabled={pending} className="btn-secondary">
        {pending ? "Ajout…" : "Ajouter le contrôle"}
      </button>
    </form>
  );
}
