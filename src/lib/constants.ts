export const APP_NAME = "GRC Pilot";
export const APP_SUBTITLE = "Risques & Conformité";

export type Option = { value: string; label: string };

export const ROLES: readonly Option[] = [
  { value: "ADMIN", label: "Administrateur" },
  { value: "RISK_MANAGER", label: "Risk Manager" },
  { value: "AUDITEUR", label: "Auditeur" },
  { value: "ANALYSTE", label: "Analyste" },
];

export const RISK_CATEGORIES: readonly Option[] = [
  { value: "OPERATIONNEL", label: "Opérationnel" },
  { value: "FINANCIER", label: "Financier" },
  { value: "CONFORMITE", label: "Conformité" },
  { value: "CYBER", label: "Cybersécurité" },
  { value: "RH", label: "Ressources humaines" },
  { value: "HSE", label: "Santé / Sécurité / Environnement" },
  { value: "STRATEGIQUE", label: "Stratégique" },
  { value: "FOURNISSEUR", label: "Tiers / Fournisseurs" },
];

export const RISK_STATUSES: readonly Option[] = [
  { value: "IDENTIFIE", label: "Identifié" },
  { value: "EN_ANALYSE", label: "En analyse" },
  { value: "EN_TRAITEMENT", label: "En traitement" },
  { value: "ACCEPTE", label: "Accepté" },
  { value: "CLOS", label: "Clos" },
];

export const RISK_TREATMENTS: readonly Option[] = [
  { value: "EVITER", label: "Éviter" },
  { value: "REDUIRE", label: "Réduire" },
  { value: "TRANSFERER", label: "Transférer" },
  { value: "ACCEPTER", label: "Accepter" },
];

export const RISK_LEVELS: readonly Option[] = [
  { value: "CRITIQUE", label: "Critique" },
  { value: "ELEVE", label: "Élevé" },
  { value: "MODERE", label: "Modéré" },
  { value: "FAIBLE", label: "Faible" },
];

export const ACTION_TYPES: readonly Option[] = [
  { value: "CORRECTIVE", label: "Corrective" },
  { value: "PREVENTIVE", label: "Préventive" },
  { value: "AMELIORATION", label: "Amélioration continue" },
];

export const ACTION_STATUSES: readonly Option[] = [
  { value: "A_FAIRE", label: "À faire" },
  { value: "EN_COURS", label: "En cours" },
  { value: "TERMINEE", label: "Terminée" },
  { value: "ANNULEE", label: "Annulée" },
];

export const ACTION_PRIORITIES: readonly Option[] = [
  { value: "BASSE", label: "Basse" },
  { value: "MOYENNE", label: "Moyenne" },
  { value: "HAUTE", label: "Haute" },
  { value: "CRITIQUE", label: "Critique" },
];

export const CONTROL_TYPES: readonly Option[] = [
  { value: "PREVENTIF", label: "Préventif" },
  { value: "DETECTIF", label: "Détectif" },
  { value: "CORRECTIF", label: "Correctif" },
];

export const CONTROL_STATUSES: readonly Option[] = [
  { value: "A_DEFINIR", label: "À définir" },
  { value: "EN_PLACE", label: "En place" },
  { value: "A_RENFORCER", label: "À renforcer" },
  { value: "INEFFICACE", label: "Inefficace" },
];

export const COMPLIANCE_STATUSES: readonly Option[] = [
  { value: "NON_EVALUE", label: "Non évalué" },
  { value: "CONFORME", label: "Conforme" },
  { value: "PARTIEL", label: "Partiellement conforme" },
  { value: "NON_CONFORME", label: "Non conforme" },
  { value: "NON_APPLICABLE", label: "Non applicable" },
];

export const COMPLIANCE_SCORES: Record<string, number> = {
  NON_EVALUE: 0,
  CONFORME: 100,
  PARTIEL: 50,
  NON_CONFORME: 0,
  NON_APPLICABLE: 100,
};

export function labelOf(options: readonly Option[], value: string | null | undefined): string {
  if (!value) return "—";
  return options.find((option) => option.value === value)?.label ?? value;
}

export function riskLevelFromScore(score: number): string {
  if (score >= 20) return "CRITIQUE";
  if (score >= 12) return "ELEVE";
  if (score >= 6) return "MODERE";
  return "FAIBLE";
}

export const RISK_LEVEL_BADGE: Record<string, string> = {
  CRITIQUE: "bg-red-100 text-red-700 ring-red-200",
  ELEVE: "bg-orange-100 text-orange-700 ring-orange-200",
  MODERE: "bg-amber-100 text-amber-800 ring-amber-200",
  FAIBLE: "bg-emerald-100 text-emerald-700 ring-emerald-200",
};

export const RISK_LEVEL_DOT: Record<string, string> = {
  CRITIQUE: "bg-red-500",
  ELEVE: "bg-orange-500",
  MODERE: "bg-amber-400",
  FAIBLE: "bg-emerald-500",
};

export const RISK_STATUS_BADGE: Record<string, string> = {
  IDENTIFIE: "bg-slate-100 text-slate-600 ring-slate-200",
  EN_ANALYSE: "bg-blue-100 text-blue-700 ring-blue-200",
  EN_TRAITEMENT: "bg-indigo-100 text-indigo-700 ring-indigo-200",
  ACCEPTE: "bg-amber-100 text-amber-800 ring-amber-200",
  CLOS: "bg-emerald-100 text-emerald-700 ring-emerald-200",
};

export const ACTION_STATUS_BADGE: Record<string, string> = {
  A_FAIRE: "bg-slate-100 text-slate-700 ring-slate-200",
  EN_COURS: "bg-blue-100 text-blue-700 ring-blue-200",
  TERMINEE: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  ANNULEE: "bg-slate-100 text-slate-500 ring-slate-200",
};

export const COMPLIANCE_BADGE: Record<string, string> = {
  NON_EVALUE: "bg-slate-100 text-slate-600 ring-slate-200",
  CONFORME: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  PARTIEL: "bg-amber-100 text-amber-800 ring-amber-200",
  NON_CONFORME: "bg-red-100 text-red-700 ring-red-200",
  NON_APPLICABLE: "bg-slate-100 text-slate-500 ring-slate-200",
};

export const CONTROL_STATUS_BADGE: Record<string, string> = {
  A_DEFINIR: "bg-slate-100 text-slate-600 ring-slate-200",
  EN_PLACE: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  A_RENFORCER: "bg-amber-100 text-amber-800 ring-amber-200",
  INEFFICACE: "bg-red-100 text-red-700 ring-red-200",
};

export const PRIORITY_BADGE: Record<string, string> = {
  BASSE: "bg-slate-100 text-slate-600 ring-slate-200",
  MOYENNE: "bg-blue-100 text-blue-700 ring-blue-200",
  HAUTE: "bg-orange-100 text-orange-700 ring-orange-200",
  CRITIQUE: "bg-red-100 text-red-700 ring-red-200",
};

export const AUDIT_ACTIONS: readonly Option[] = [
  { value: "CREATE", label: "Création" },
  { value: "UPDATE", label: "Mise à jour" },
  { value: "DELETE", label: "Suppression" },
  { value: "IMPORT", label: "Import" },
  { value: "ASSESS", label: "Évaluation" },
  { value: "STATUS", label: "Changement de statut" },
  { value: "PERMISSION", label: "Permissions" },
  { value: "LOGIN", label: "Connexion" },
];

export const AUDIT_TARGETS: readonly Option[] = [
  { value: "RISK", label: "Risque" },
  { value: "ACTION", label: "Action" },
  { value: "ASSESSMENT", label: "Évaluation de conformité" },
  { value: "CONTROL", label: "Contrôle" },
  { value: "ENTITY", label: "Entité" },
  { value: "USER", label: "Utilisateur" },
  { value: "PERMISSION", label: "Permission" },
];

export const AUDIT_ACTION_BADGE: Record<string, string> = {
  CREATE: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  UPDATE: "bg-blue-100 text-blue-700 ring-blue-200",
  DELETE: "bg-red-100 text-red-700 ring-red-200",
  IMPORT: "bg-indigo-100 text-indigo-700 ring-indigo-200",
  ASSESS: "bg-violet-100 text-violet-700 ring-violet-200",
  STATUS: "bg-amber-100 text-amber-800 ring-amber-200",
  PERMISSION: "bg-cyan-100 text-cyan-700 ring-cyan-200",
  LOGIN: "bg-slate-100 text-slate-600 ring-slate-200",
};

export const NOTIFICATION_KIND_LABELS: Record<string, string> = {
  ACTION: "Action",
  REVIEW: "Revue de risque",
  COMPLIANCE: "Écart de conformité",
};

export const ROLE_BADGE: Record<string, string> = {
  ADMIN: "bg-indigo-100 text-indigo-700 ring-indigo-200",
  RISK_MANAGER: "bg-violet-100 text-violet-700 ring-violet-200",
  AUDITEUR: "bg-cyan-100 text-cyan-700 ring-cyan-200",
  ANALYSTE: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function matrixCellClass(score: number, empty: boolean): string {
  if (empty) return "bg-slate-50 text-slate-300 ring-1 ring-inset ring-slate-100";
  if (score >= 20) return "bg-red-500 text-white ring-1 ring-inset ring-red-600";
  if (score >= 12) return "bg-orange-400 text-white ring-1 ring-inset ring-orange-500";
  if (score >= 6) return "bg-amber-300 text-amber-950 ring-1 ring-inset ring-amber-400";
  return "bg-emerald-300 text-emerald-950 ring-1 ring-inset ring-emerald-400";
}
