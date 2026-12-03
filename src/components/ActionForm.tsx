"use client";

import { useActionState } from "react";

import { createAction, type FormState } from "@/app/actions/actions";
import { ACTION_PRIORITIES, ACTION_TYPES } from "@/lib/constants";

type UserOption = { id: string; name: string };
type RiskOption = { id: string; reference: string; title: string };
type RequirementOption = { id: string; label: string };

export function ActionForm({
  users,
  risks,
  requirements,
  defaultRiskId,
  returnTo,
}: {
  users: UserOption[];
  risks: RiskOption[];
  requirements: RequirementOption[];
  defaultRiskId?: string;
  returnTo: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createAction, null);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="returnTo" value={returnTo} />

      {state?.error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {state.error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="action-title" className="label">
            Intitulé de l&apos;action *
          </label>
          <input
            id="action-title"
            name="title"
            required
            className="input"
            placeholder="Ex. Déployer l'authentification multifacteur"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="action-description" className="label">
            Description
          </label>
          <textarea
            id="action-description"
            name="description"
            rows={2}
            className="input"
            placeholder="Décrivez le livrable attendu et les étapes clés."
          />
        </div>

        <div>
          <label htmlFor="action-type" className="label">
            Type
          </label>
          <select id="action-type" name="type" defaultValue="CORRECTIVE" className="input">
            {ACTION_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="action-priority" className="label">
            Priorité
          </label>
          <select id="action-priority" name="priority" defaultValue="MOYENNE" className="input">
            {ACTION_PRIORITIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="action-owner" className="label">
            Responsable
          </label>
          <select id="action-owner" name="ownerId" defaultValue="" className="input">
            <option value="">Non assigné</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="action-due" className="label">
            Échéance
          </label>
          <input id="action-due" name="dueDate" type="date" className="input" />
        </div>

        <div>
          <label htmlFor="action-risk" className="label">
            Risque associé
          </label>
          <select id="action-risk" name="riskId" defaultValue={defaultRiskId ?? ""} className="input">
            <option value="">Aucun</option>
            {risks.map((risk) => (
              <option key={risk.id} value={risk.id}>
                {risk.reference} — {risk.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="action-requirement" className="label">
            Exigence liée
          </label>
          <select id="action-requirement" name="requirementId" defaultValue="" className="input">
            <option value="">Aucune</option>
            {requirements.map((requirement) => (
              <option key={requirement.id} value={requirement.id}>
                {requirement.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button type="submit" disabled={pending} className="btn-primary">
        {pending ? "Création…" : "Créer l'action"}
      </button>
    </form>
  );
}
