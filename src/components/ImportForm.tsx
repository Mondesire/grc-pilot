"use client";

import { useActionState } from "react";

import { importRisks, type ImportState } from "@/app/actions/import";

export function ImportForm() {
  const [state, formAction, pending] = useActionState<ImportState, FormData>(importRisks, null);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-indigo-900">
        <p className="font-semibold">Format attendu</p>
        <p className="mt-1 text-xs leading-relaxed text-indigo-800">
          Colonnes : <strong>Intitulé</strong>, catégorie, probabilité (1-5), impact (1-5),
          description, statut, traitement, propriétaire (email ou nom), échéance. La référence est
          générée automatiquement si elle est absente.
        </p>
        <a href="/api/import/template" className="mt-3 inline-flex text-xs font-semibold text-indigo-700 underline underline-offset-2">
          Télécharger le modèle Excel
        </a>
      </div>

      <form action={formAction} className="space-y-3">
        <div>
          <label htmlFor="risk-import-file" className="label">
            Fichier Excel ou CSV
          </label>
          <input
            id="risk-import-file"
            name="file"
            type="file"
            accept=".xlsx,.xls,.csv"
            required
            className="block w-full cursor-pointer rounded-lg border border-dashed border-slate-300 bg-white px-3 py-3 text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
          />
          <p className="mt-1.5 text-xs text-slate-400">Taille maximale : 8 Mo. Seule la première feuille est lue.</p>
        </div>

        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Import en cours…" : "Importer les risques"}
        </button>
      </form>

      {state ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            state.status === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <p className="font-semibold">
            {state.status === "success"
              ? `${state.created} risque(s) importé(s)`
              : "L'import n'a pas pu être finalisé"}
            {state.skipped > 0 ? ` · ${state.skipped} ligne(s) ignorée(s)` : ""}
          </p>
          {state.messages.length > 0 ? (
            <ul className="mt-2 space-y-1 text-xs">
              {state.messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
