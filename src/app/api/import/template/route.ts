import * as XLSX from "xlsx";

import { hasPermission } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth";
import { RISK_CATEGORIES, RISK_STATUSES, RISK_TREATMENTS } from "@/lib/constants";
import { PERMISSIONS } from "@/lib/permissions";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Non autorisé.", { status: 401 });
  if (!(await hasPermission(user.role, PERMISSIONS.DATA_IMPORT))) {
    return new Response("Accès refusé.", { status: 403 });
  }

  const workbook = XLSX.utils.book_new();

  const risks = XLSX.utils.aoa_to_sheet([
    [
      "Référence",
      "Intitulé",
      "Description",
      "Catégorie",
      "Probabilité",
      "Impact",
      "Statut",
      "Traitement",
      "Propriétaire",
      "Échéance",
    ],
    [
      "",
      "Exemple — supprimez cette ligne avant l'import",
      "Description facultative du risque",
      "Cybersécurité",
      3,
      4,
      "Identifié",
      "Réduire",
      "prenom.nom@organisation.com",
      "31/12/2026",
    ],
  ]);
  risks["!cols"] = [
    { wch: 14 },
    { wch: 42 },
    { wch: 50 },
    { wch: 22 },
    { wch: 12 },
    { wch: 10 },
    { wch: 18 },
    { wch: 16 },
    { wch: 32 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(workbook, risks, "Risques");

  const lists = XLSX.utils.aoa_to_sheet([
    ["Catégories", "Statuts", "Traitements"],
    ...Array.from({ length: Math.max(RISK_CATEGORIES.length, RISK_STATUSES.length, RISK_TREATMENTS.length) }).map(
      (_, index) => [
        RISK_CATEGORIES[index]?.label ?? "",
        RISK_STATUSES[index]?.label ?? "",
        RISK_TREATMENTS[index]?.label ?? "",
      ],
    ),
  ]);
  lists["!cols"] = [{ wch: 34 }, { wch: 24 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(workbook, lists, "Listes");

  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="modele-import-risques.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
