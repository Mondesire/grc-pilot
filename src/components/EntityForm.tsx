"use client";

import { useActionState } from "react";

import { createEntity, type EntityFormState } from "@/app/actions/entities";

export function EntityForm() {
  const [state, formAction, pending] = useActionState<EntityFormState, FormData>(createEntity, null);

  return (
    <form action={formAction} className="grid gap-4 md:grid-cols-2">
      {state?.error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 md:col-span-2">
          {state.error}
        </div>
      ) : null}

      <div>
        <label htmlFor="entity-name" className="label">
          Nom de l&apos;entité *
        </label>
        <input id="entity-name" name="name" required className="input" placeholder="Ex. Filiale — Bamako" />
      </div>

      <div>
        <label htmlFor="entity-code" className="label">
          Code (optionnel)
        </label>
        <input
          id="entity-code"
          name="code"
          className="input uppercase"
          placeholder="Ex. FILIALE-BKO"
          maxLength={24}
        />
      </div>

      <div className="md:col-span-2">
        <label htmlFor="entity-description" className="label">
          Description
        </label>
        <textarea
          id="entity-description"
          name="description"
          rows={2}
          className="input"
          placeholder="Périmètre, activités ou particularités de l'entité."
        />
      </div>

      <div className="md:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Création…" : "Créer l'entité"}
        </button>
      </div>
    </form>
  );
}
