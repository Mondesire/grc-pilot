import Link from "next/link";

import { requireEntityContext } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

import { RiskForm } from "@/components/RiskForm";
import { PageHeader } from "@/components/ui";

export default async function NewRiskPage() {
  const { entity } = await requireEntityContext(PERMISSIONS.RISK_CREATE);
  const owners = await prisma.user.findMany({
    where: { active: true, OR: [{ entityId: entity.id }, { entityId: null }] },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Nouveau risque"
        subtitle={`Identifiez et évaluez un nouveau risque pour ${entity.name}.`}
      >
        <Link href="/risks" className="btn-secondary">
          Retour au registre
        </Link>
      </PageHeader>

      <div className="card p-6">
        <RiskForm owners={owners} />
      </div>

      <p className="mt-4 text-xs text-slate-400">
        Le score de criticité est calculé automatiquement : probabilité (1 à 5) × impact (1 à 5).
        Il détermine le niveau affiché dans la matrice.
      </p>
    </div>
  );
}
