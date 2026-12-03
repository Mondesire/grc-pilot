"use client";

import { deleteRisk } from "@/app/actions/risks";

export function DeleteRiskButton({ id }: { id: string }) {
  return (
    <form
      action={deleteRisk}
      onSubmit={(event) => {
        if (!window.confirm("Supprimer définitivement ce risque et ses liens ? Cette action est irréversible.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn-danger btn-sm">
        Supprimer le risque
      </button>
    </form>
  );
}
