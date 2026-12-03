"use client";

import { useActionState } from "react";

import { createUser, type UserFormState } from "@/app/actions/users";
import { ROLES } from "@/lib/constants";

type EntityOption = { id: string; name: string };

export function UserForm({ entities }: { entities: EntityOption[] }) {
  const [state, formAction, pending] = useActionState<UserFormState, FormData>(createUser, null);

  return (
    <form action={formAction} className="grid gap-4 md:grid-cols-2">
      {state?.error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 md:col-span-2">
          {state.error}
        </div>
      ) : null}

      <div>
        <label htmlFor="user-name" className="label">
          Nom complet *
        </label>
        <input id="user-name" name="name" required className="input" placeholder="Ex. Awa Koné" />
      </div>

      <div>
        <label htmlFor="user-email" className="label">
          Email *
        </label>
        <input id="user-email" name="email" type="email" required className="input" placeholder="prenom.nom@organisation.com" />
      </div>

      <div>
        <label htmlFor="user-password" className="label">
          Mot de passe provisoire *
        </label>
        <input
          id="user-password"
          name="password"
          type="password"
          minLength={8}
          required
          className="input"
          placeholder="8 caractères minimum"
        />
      </div>

      <div>
        <label htmlFor="user-role" className="label">
          Rôle
        </label>
        <select id="user-role" name="role" defaultValue="ANALYSTE" className="input">
          {ROLES.map((role) => (
            <option key={role.value} value={role.value}>
              {role.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="user-entity" className="label">
          Entité de rattachement
        </label>
        <select id="user-entity" name="entityId" defaultValue="" className="input">
          <option value="">Aucune (accès transversal)</option>
          {entities.map((entity) => (
            <option key={entity.id} value={entity.id}>
              {entity.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-end md:col-span-2">
        <button type="submit" disabled={pending} className="btn-primary">
          {pending ? "Création…" : "Créer l'utilisateur"}
        </button>
      </div>
    </form>
  );
}
