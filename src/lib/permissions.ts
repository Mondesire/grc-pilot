export const PERMISSIONS = {
  RISK_VIEW: "risk.view",
  RISK_CREATE: "risk.create",
  RISK_UPDATE: "risk.update",
  RISK_DELETE: "risk.delete",
  ACTION_VIEW: "action.view",
  ACTION_MANAGE: "action.manage",
  COMPLIANCE_VIEW: "compliance.view",
  COMPLIANCE_MANAGE: "compliance.manage",
  AUDIT_VIEW: "audit.view",
  ENTITY_MANAGE: "entity.manage",
  USER_MANAGE: "user.manage",
  PERMISSION_MANAGE: "permission.manage",
  DATA_IMPORT: "data.import",
  DATA_EXPORT: "data.export",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type PermissionGroup = {
  title: string;
  description?: string;
  permissions: Array<{ value: Permission; label: string }>;
};

export const PERMISSION_GROUPS: readonly PermissionGroup[] = [
  {
    title: "Risques",
    description: "Registre, évaluation et suppression des risques.",
    permissions: [
      { value: PERMISSIONS.RISK_VIEW, label: "Consulter les risques" },
      { value: PERMISSIONS.RISK_CREATE, label: "Créer un risque" },
      { value: PERMISSIONS.RISK_UPDATE, label: "Modifier un risque" },
      { value: PERMISSIONS.RISK_DELETE, label: "Supprimer un risque" },
    ],
  },
  {
    title: "Plans d'action",
    permissions: [
      { value: PERMISSIONS.ACTION_VIEW, label: "Consulter les actions" },
      { value: PERMISSIONS.ACTION_MANAGE, label: "Créer et mettre à jour les actions" },
    ],
  },
  {
    title: "Conformité",
    permissions: [
      { value: PERMISSIONS.COMPLIANCE_VIEW, label: "Consulter la conformité" },
      { value: PERMISSIONS.COMPLIANCE_MANAGE, label: "Évaluer les exigences" },
    ],
  },
  {
    title: "Gouvernance",
    permissions: [
      { value: PERMISSIONS.AUDIT_VIEW, label: "Consulter le journal d'audit" },
      { value: PERMISSIONS.ENTITY_MANAGE, label: "Gérer les entités" },
      { value: PERMISSIONS.USER_MANAGE, label: "Gérer les utilisateurs" },
      { value: PERMISSIONS.PERMISSION_MANAGE, label: "Gérer les permissions des rôles" },
    ],
  },
  {
    title: "Données",
    permissions: [
      { value: PERMISSIONS.DATA_IMPORT, label: "Importer des données (Excel)" },
      { value: PERMISSIONS.DATA_EXPORT, label: "Exporter des données (PDF)" },
    ],
  },
];

export const ALL_PERMISSIONS: readonly Permission[] = PERMISSION_GROUPS.flatMap((group) =>
  group.permissions.map((permission) => permission.value),
);

export const ROLE_PERMISSION_DEFAULTS: Record<string, readonly Permission[]> = {
  ADMIN: ALL_PERMISSIONS,
  RISK_MANAGER: [
    PERMISSIONS.RISK_VIEW,
    PERMISSIONS.RISK_CREATE,
    PERMISSIONS.RISK_UPDATE,
    PERMISSIONS.RISK_DELETE,
    PERMISSIONS.ACTION_VIEW,
    PERMISSIONS.ACTION_MANAGE,
    PERMISSIONS.COMPLIANCE_VIEW,
    PERMISSIONS.COMPLIANCE_MANAGE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.DATA_IMPORT,
    PERMISSIONS.DATA_EXPORT,
  ],
  AUDITEUR: [
    PERMISSIONS.RISK_VIEW,
    PERMISSIONS.ACTION_VIEW,
    PERMISSIONS.COMPLIANCE_VIEW,
    PERMISSIONS.COMPLIANCE_MANAGE,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.DATA_EXPORT,
  ],
  ANALYSTE: [
    PERMISSIONS.RISK_VIEW,
    PERMISSIONS.RISK_CREATE,
    PERMISSIONS.ACTION_VIEW,
    PERMISSIONS.ACTION_MANAGE,
    PERMISSIONS.COMPLIANCE_VIEW,
    PERMISSIONS.DATA_EXPORT,
  ],
};

export function defaultPermissionsForRole(role: string): Set<Permission> {
  return new Set(ROLE_PERMISSION_DEFAULTS[role] ?? []);
}

export function permissionLabel(permission: string): string {
  for (const group of PERMISSION_GROUPS) {
    const found = group.permissions.find((item) => item.value === permission);
    if (found) return found.label;
  }
  return permission;
}
