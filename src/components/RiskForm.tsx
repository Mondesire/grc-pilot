"use client";

import { useActionState, useState } from "react";

import { saveRisk, type FormState } from "@/app/actions/risks";
import {
  labelOf,
  RISK_CATEGORIES,
  RISK_LEVEL_BADGE,
  RISK_LEVELS,
  RISK_STATUSES,
  RISK_TREATMENTS,
  riskLevelFromScore,
} from "@/lib/constants";
import { cn } from "@/lib/utils";

const LEVELS = [
  { value: 1, label: "1 — Très faible" },
  { value: 2, label: "2 — Faible" },
  { value: 3, label: "3 — Moyen" },
  { value: 4, label: "4 — Élevé" },
  { value: 5, label: "5 — Très élevé" },
];

export type RiskFormValues = {
  id?: string;
  title?: string;
  description?: string | null;
  category?: string;
  probability?: number;
  impact?: number;
  status?: string;
  treatment?: string;
  ownerId?: string | null;
  dueDate?: string | null;
};

export function RiskForm({
  risk,
  owners,
}: {
  risk?: RiskFormValues;
  owners: Array<{ id: string; name: string }>;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveRisk, null);
  const [probability, setProbability] = useState(risk?.probability ?? 3);
  const [impact, setImpact] = useState(risk?.impact ?? 3);

  const score = probability * impact;
  const level = riskLevelFromScore(score);

  return (
    <form action={formAction} className="space-y-6">
      {risk?.id ? <input type="hidden" name="id" value={risk.id} /> : null}

      {state?.error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          {state.error}
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="title" className="label">
            Intitulé du risque *
          </label>
          <input
            id="title"
            name="title"
            required
            defaultValue={risk?.title ?? ""}
            className="input"
            placeholder="Ex. Fuite de données clients"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            defaultValue={risk?.description ?? ""}
            className="input"
            placeholder="Décrivez le risque, ses causes et ses conséquences potentielles."
          />
        </div>

        <div>
          <label htmlFor="category" className="label">
            Catégorie *
          </label>
          <select id="category" name="category" required defaultValue={risk?.category ?? "OPERATIONNEL"} className="input">
            {RISK_CATEGORIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ownerId" className="label">
            Propriétaire
          </label>
          <select id="ownerId" name="ownerId" defaultValue={risk?.ownerId ?? ""} className="input">
            <option value="">Non assigné</option>
            {owners.map((owner) => (
              <option key={owner.id} value={owner.id}>
                {owner.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="probability" className="label">
            Probabilité *
          </label>
          <select
            id="probability"
            name="probability"
            required
            value={probability}
            onChange={(event) => setProbability(Number(event.target.value))}
            className="input"
          >
            {LEVELS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="impact" className="label">
            Impact *
          </label>
          <select
            id="impact"
            name="impact"
            required
            value={impact}
            onChange={(event) => setImpact(Number(event.target.value))}
            className="input"
          >
            {LEVELS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="treatment" className="label">
            Stratégie de traitement
          </label>
          <select id="treatment" name="treatment" defaultValue={risk?.treatment ?? "REDUIRE"} className="input">
            {RISK_TREATMENTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="status" className="label">
            Statut
          </label>
          <select id="status" name="status" defaultValue={risk?.status ?? "IDENTIFIE"} className="input">
            {RISK_STATUSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="dueDate" className="label">
            Échéance de revue
          </label>
          <input
            id="dueDate"
            name="dueDate"
            type="date"
            defaultValue={risk?.dueDate ?? ""}
            className="input"
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Criticité calculée</p>
          <div className="mt-1 flex items-center gap-3">
            <p className="text-3xl font-bold text-slate-900">
              {score}
              <span className="ml-1 text-sm font-medium text-slate-400">/ 25</span>
            </p>
            <span className={cn("badge", RISK_LEVEL_BADGE[level])}>{labelOf(RISK_LEVELS, level)}</span>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Probabilité {probability} × Impact {impact}. Niveau recalculé automatiquement à
          l&apos;enregistrement.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Enregistrement…" : risk?.id ? "Enregistrer les modifications" : "Créer le risque"}
        </button>
        <p className="text-xs text-slate-400">Les champs marqués * sont obligatoires.</p>
      </div>
    </form>
  );
}
