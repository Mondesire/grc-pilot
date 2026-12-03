"use server";

import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";

import { logAudit } from "@/lib/audit";
import { getActiveEntity } from "@/lib/auth";
import {
  RISK_CATEGORIES,
  RISK_STATUSES,
  RISK_TREATMENTS,
  riskLevelFromScore,
} from "@/lib/constants";
import { requirePermission } from "@/lib/guards";
import { PERMISSIONS } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export type ImportState =
  | {
      status: "success" | "error";
      created: number;
      skipped: number;
      messages: string[];
    }
  | null;

type SheetRow = Record<string, unknown>;

const HEADER_ALIASES: Record<string, string[]> = {
  reference: ["reference", "ref", "code", "id"],
  title: ["titre", "intitule", "libelle", "risque", "nom", "title"],
  description: ["description", "detail", "details"],
  category: ["categorie", "category", "famille"],
  probability: ["probabilite", "probability", "p", "vraisemblance"],
  impact: ["impact", "i", "gravite", "consequence"],
  status: ["statut", "status", "etat"],
  treatment: ["traitement", "treatment", "strategie"],
  owner: ["proprietaire", "responsable", "owner", "email", "pilote"],
  dueDate: ["echeance", "datederevue", "daterevue", "dueDate", "reviewdate"],
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function normalizeRow(row: SheetRow): SheetRow {
  const normalized: SheetRow = {};
  for (const [key, value] of Object.entries(row)) {
    const cleanKey = normalize(key);
    const field = Object.entries(HEADER_ALIASES).find(([, aliases]) =>
      aliases.some((alias) => normalize(alias) === cleanKey),
    );
    if (field) normalized[field[0]] = value;
  }
  return normalized;
}

function matchOption(
  options: readonly { value: string; label: string }[],
  raw: unknown,
): string | null {
  if (raw === null || raw === undefined || String(raw).trim() === "") return null;
  const value = normalize(String(raw));
  return (
    options.find((option) => normalize(option.value) === value || normalize(option.label) === value)
      ?.value ?? null
  );
}

function parseImportDate(raw: unknown): Date | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
  if (typeof raw === "number") {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (!parsed) return null;
    return new Date(parsed.y, parsed.m - 1, parsed.d, 12);
  }
  const value = String(raw).trim();
  const french = value.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (french) {
    return new Date(Number(french[3]), Number(french[2]) - 1, Number(french[1]), 12);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(12, 0, 0, 0);
  return date;
}

async function nextReference(entityId: string): Promise<string> {
  const year = new Date().getFullYear();
  let sequence = (await prisma.risk.count({ where: { entityId } })) + 1;
  let reference = `R-${year}-${String(sequence).padStart(3, "0")}`;
  while (await prisma.risk.findFirst({ where: { entityId, reference } })) {
    sequence += 1;
    reference = `R-${year}-${String(sequence).padStart(3, "0")}`;
  }
  return reference;
}

export async function importRisks(
  _previous: ImportState,
  formData: FormData,
): Promise<ImportState> {
  const user = await requirePermission(PERMISSIONS.DATA_IMPORT);
  const entity = await getActiveEntity(user);
  if (!entity) return { status: "error", created: 0, skipped: 0, messages: ["Aucune entité active."] };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", created: 0, skipped: 0, messages: ["Sélectionnez un fichier Excel (.xlsx, .xls) ou CSV."] };
  }
  if (file.size > 8 * 1024 * 1024) {
    return { status: "error", created: 0, skipped: 0, messages: ["Le fichier ne doit pas dépasser 8 Mo."] };
  }

  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension || !["xlsx", "xls", "csv"].includes(extension)) {
    return {
      status: "error",
      created: 0,
      skipped: 0,
      messages: ["Format non pris en charge. Utilisez un fichier .xlsx, .xls ou .csv."],
    };
  }

  let rows: SheetRow[];
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    if (!sheet) throw new Error("Feuille vide");
    rows = XLSX.utils.sheet_to_json<SheetRow>(sheet, { defval: "", raw: true });
  } catch {
    return {
      status: "error",
      created: 0,
      skipped: 0,
      messages: ["Impossible de lire le fichier. Vérifiez qu'il s'agit d'un classeur Excel valide."],
    };
  }

  if (rows.length === 0) {
    return { status: "error", created: 0, skipped: 0, messages: ["Le fichier ne contient aucune ligne de données."] };
  }

  const owners = await prisma.user.findMany({
    where: { entityId: entity.id },
    select: { id: true, email: true, name: true },
  });

  let created = 0;
  let skipped = 0;
  const messages: string[] = [];

  for (let index = 0; index < rows.length; index += 1) {
    const rowNumber = index + 2;
    const row = normalizeRow(rows[index]);
    const title = String(row.title ?? "").trim();

    if (!title) {
      skipped += 1;
      messages.push(`Ligne ${rowNumber} ignorée : intitulé manquant.`);
      continue;
    }

    const category = matchOption(RISK_CATEGORIES, row.category);
    if (!category) {
      skipped += 1;
      messages.push(`Ligne ${rowNumber} ignorée : catégorie absente ou inconnue.`);
      continue;
    }

    const probability = Number(row.probability);
    const impact = Number(row.impact);
    if (!Number.isInteger(probability) || probability < 1 || probability > 5) {
      skipped += 1;
      messages.push(`Ligne ${rowNumber} ignorée : probabilité invalide (1 à 5).`);
      continue;
    }
    if (!Number.isInteger(impact) || impact < 1 || impact > 5) {
      skipped += 1;
      messages.push(`Ligne ${rowNumber} ignorée : impact invalide (1 à 5).`);
      continue;
    }

    const status = matchOption(RISK_STATUSES, row.status) ?? "IDENTIFIE";
    const treatment = matchOption(RISK_TREATMENTS, row.treatment) ?? "REDUIRE";
    const score = probability * impact;
    const level = riskLevelFromScore(score);

    const ownerRaw = String(row.owner ?? "").trim().toLowerCase();
    const owner = ownerRaw
      ? owners.find(
          (candidate) =>
            candidate.email.toLowerCase() === ownerRaw || normalize(candidate.name) === normalize(ownerRaw),
        )
      : undefined;
    if (ownerRaw && !owner) {
      messages.push(`Ligne ${rowNumber} : propriétaire « ${row.owner} » introuvable, risque non assigné.`);
    }

    let reference = String(row.reference ?? "").trim();
    if (reference) {
      const existing = await prisma.risk.findFirst({ where: { entityId: entity.id, reference } });
      if (existing) {
        skipped += 1;
        messages.push(`Ligne ${rowNumber} ignorée : la référence ${reference} existe déjà.`);
        continue;
      }
    } else {
      reference = await nextReference(entity.id);
    }

    await prisma.risk.create({
      data: {
        entityId: entity.id,
        reference,
        title,
        description: String(row.description ?? "").trim() || null,
        category,
        probability,
        impact,
        score,
        level,
        status,
        treatment,
        ownerId: owner?.id ?? null,
        dueDate: parseImportDate(row.dueDate),
      },
    });
    created += 1;
  }

  if (created > 0) {
    await logAudit({
      entityId: entity.id,
      actor: user,
      action: "IMPORT",
      targetType: "RISK",
      summary: `Import Excel : ${created} risque(s) créé(s), ${skipped} ligne(s) ignorée(s)`,
      metadata: { file: file.name, created, skipped },
    });

    revalidatePath("/");
    revalidatePath("/risks");
    revalidatePath("/audit");
  }

  return {
    status: created > 0 ? "success" : "error",
    created,
    skipped,
    messages: messages.slice(0, 30),
  };
}
