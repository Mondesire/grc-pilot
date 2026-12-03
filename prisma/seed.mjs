import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const days = (n) => new Date(Date.now() + n * 86400000);

function levelFromScore(score) {
  if (score >= 20) return "CRITIQUE";
  if (score >= 12) return "ELEVE";
  if (score >= 6) return "MODERE";
  return "FAIBLE";
}

const ROLE_PERMISSION_DEFAULTS = {
  ADMIN: [
    "risk.view",
    "risk.create",
    "risk.update",
    "risk.delete",
    "action.view",
    "action.manage",
    "compliance.view",
    "compliance.manage",
    "audit.view",
    "entity.manage",
    "user.manage",
    "permission.manage",
    "data.import",
    "data.export",
  ],
  RISK_MANAGER: [
    "risk.view",
    "risk.create",
    "risk.update",
    "risk.delete",
    "action.view",
    "action.manage",
    "compliance.view",
    "compliance.manage",
    "audit.view",
    "data.import",
    "data.export",
  ],
  AUDITEUR: [
    "risk.view",
    "action.view",
    "compliance.view",
    "compliance.manage",
    "audit.view",
    "data.export",
  ],
  ANALYSTE: [
    "risk.view",
    "risk.create",
    "action.view",
    "action.manage",
    "compliance.view",
    "data.export",
  ],
};

async function main() {
  // Remise a zero (le seed est reserve a l'environnement de demonstration)
  await prisma.auditLog.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.session.deleteMany();
  await prisma.complianceAssessment.deleteMany();
  await prisma.action.deleteMany();
  await prisma.control.deleteMany();
  await prisma.requirement.deleteMany();
  await prisma.framework.deleteMany();
  await prisma.risk.deleteMany();
  await prisma.user.deleteMany();
  await prisma.entity.deleteMany();

  const siege = await prisma.entity.create({
    data: {
      code: "SIEGE",
      name: "Siège — Abidjan",
      description: "Siège social : directions, finance, ressources humaines et systèmes d'information.",
    },
  });
  const agence = await prisma.entity.create({
    data: {
      code: "AGENCE",
      name: "Agence — Dakar",
      description: "Agence commerciale : opérations, relation client et développement régional.",
    },
  });

  const adminPassword = await bcrypt.hash("Admin@2026!", 10);
  const managerPassword = await bcrypt.hash("Responsable@2026!", 10);
  const auditorPassword = await bcrypt.hash("Auditeur@2026!", 10);
  const analystPassword = await bcrypt.hash("Analyste@2026!", 10);

  const admin = await prisma.user.create({
    data: {
      name: "MONDESIRE YAO",
      email: "admin@demo-grc.local",
      passwordHash: adminPassword,
      role: "ADMIN",
      entityId: siege.id,
    },
  });
  const manager = await prisma.user.create({
    data: {
      name: "Awa Koné",
      email: "responsable@demo-grc.local",
      passwordHash: managerPassword,
      role: "RISK_MANAGER",
      entityId: siege.id,
    },
  });
  const auditor = await prisma.user.create({
    data: {
      name: "Jean-Marc Kouassi",
      email: "auditeur@demo-grc.local",
      passwordHash: auditorPassword,
      role: "AUDITEUR",
      entityId: siege.id,
    },
  });
  const analyst = await prisma.user.create({
    data: {
      name: "Yao N'Guessan",
      email: "analyste@demo-grc.local",
      passwordHash: analystPassword,
      role: "ANALYSTE",
      entityId: agence.id,
    },
  });

  for (const [role, permissions] of Object.entries(ROLE_PERMISSION_DEFAULTS)) {
    for (const permission of ROLE_PERMISSION_DEFAULTS.ADMIN) {
      await prisma.rolePermission.create({
        data: { role, permission, allowed: permissions.includes(permission) },
      });
    }
  }

  const rgpd = await prisma.framework.create({
    data: {
      name: "RGPD",
      version: "Règlement (UE) 2016/679",
      description:
        "Règlement général sur la protection des données. Cadre de référence pour les traitements de données personnelles.",
      requirements: {
        create: [
          { reference: "ART. 5.1", title: "Principes relatifs au traitement", description: "Licéité, loyauté, transparence, limitation des finalités, minimisation, exactitude, limitation de conservation et intégrité.", category: "Principes" },
          { reference: "ART. 6", title: "Licéité du traitement", description: "Chaque traitement repose sur une base légale documentée.", category: "Bases légales" },
          { reference: "ART. 7", title: "Conditions applicables au consentement", description: "Le consentement est libre, spécifique, éclairé, univoque et révocable.", category: "Bases légales" },
          { reference: "ART. 13", title: "Information des personnes concernées", description: "Les personnes reçoivent une information claire sur le traitement de leurs données.", category: "Droits des personnes" },
          { reference: "ART. 17", title: "Droit à l'effacement", description: "Les demandes d'effacement sont traitées dans les délais et tracées.", category: "Droits des personnes" },
          { reference: "ART. 30", title: "Registre des activités de traitement", description: "Un registre à jour documente les traitements, finalités, destinataires et durées de conservation.", category: "Gouvernance" },
          { reference: "ART. 32", title: "Sécurité du traitement", description: "Mesures techniques et organisationnelles adaptées au niveau de risque.", category: "Sécurité" },
          { reference: "ART. 33", title: "Notification des violations", description: "Les violations de données sont notifiées à l'autorité compétente sous 72 heures.", category: "Incidents" },
          { reference: "ART. 35", title: "Analyse d'impact (AIPD)", description: "Une AIPD est réalisée pour les traitements susceptibles d'engendrer un risque élevé.", category: "Gouvernance" },
        ],
      },
    },
    include: { requirements: true },
  });

  const iso = await prisma.framework.create({
    data: {
      name: "ISO/IEC 27001",
      version: "2022",
      description:
        "Système de management de la sécurité de l'information (SMSI). Sélection de contrôles de l'annexe A.",
      requirements: {
        create: [
          { reference: "A.5.1", title: "Politiques de sécurité de l'information", description: "Les politiques de sécurité sont définies, approuvées, publiées et revues.", category: "Organisation" },
          { reference: "A.5.7", title: "Renseignement sur les menaces", description: "Les informations sur les menaces sont collectées et exploitées.", category: "Organisation" },
          { reference: "A.5.15", title: "Contrôle d'accès", description: "L'accès aux informations et aux systèmes est limité selon les besoins métier.", category: "Contrôles d'accès" },
          { reference: "A.5.24", title: "Gestion des incidents de sécurité", description: "Les incidents sont détectés, signalés, évalués et traités selon une procédure.", category: "Incidents" },
          { reference: "A.6.3", title: "Sensibilisation et formation", description: "Le personnel reçoit une sensibilisation et une formation régulières.", category: "Personnes" },
          { reference: "A.8.8", title: "Gestion des vulnérabilités techniques", description: "Les vulnérabilités sont identifiées et corrigées dans les délais.", category: "Sécurité technique" },
          { reference: "A.8.13", title: "Sauvegarde des informations", description: "Les sauvegardes sont réalisées, testées et protégées.", category: "Sécurité technique" },
          { reference: "A.8.16", title: "Surveillance des activités", description: "Les systèmes sont surveillés et les événements anormaux détectés.", category: "Sécurité technique" },
          { reference: "A.5.29", title: "Sécurité en cas de perturbation", description: "La continuité de la sécurité est maintenue pendant les perturbations.", category: "Continuité" },
          { reference: "A.5.30", title: "Préparation aux TIC", description: "Les capacités TIC sont préparées et testées pour la continuité d'activité.", category: "Continuité" },
        ],
      },
    },
    include: { requirements: true },
  });

  const req = (framework, reference) => framework.requirements.find((r) => r.reference === reference).id;

  const risksData = [
    { reference: "R-2026-001", entityId: siege.id, title: "Fuite de données clients", description: "Exposition de données personnelles clients suite à une faille applicative ou un accès non autorisé.", category: "CYBER", probability: 4, impact: 5, status: "EN_TRAITEMENT", treatment: "REDUIRE", ownerId: manager.id, dueDate: days(30) },
    { reference: "R-2026-002", entityId: siege.id, title: "Indisponibilité du système de paiement", description: "Panne prolongée de la plateforme de paiement entraînant une perte de revenus et une atteinte à l'image.", category: "OPERATIONNEL", probability: 3, impact: 5, status: "EN_ANALYSE", treatment: "REDUIRE", ownerId: admin.id, dueDate: days(20) },
    { reference: "R-2026-003", entityId: siege.id, title: "Registre des traitements incomplet", description: "Absence de mise à jour du registre RGPD pour plusieurs traitements métier.", category: "CONFORMITE", probability: 3, impact: 4, status: "EN_TRAITEMENT", treatment: "REDUIRE", ownerId: manager.id, dueDate: days(-5) },
    { reference: "R-2026-004", entityId: siege.id, title: "Fraude interne sur les notes de frais", description: "Détournement de fonds via des notes de frais fictives ou surévaluées.", category: "FINANCIER", probability: 2, impact: 4, status: "IDENTIFIE", treatment: "REDUIRE", ownerId: admin.id, dueDate: days(45) },
    { reference: "R-2026-005", entityId: siege.id, title: "Départ d'un expert clé", description: "Perte de compétences critiques non documentées dans l'équipe infrastructure.", category: "RH", probability: 3, impact: 3, status: "EN_ANALYSE", treatment: "REDUIRE", ownerId: manager.id, dueDate: days(60) },
    { reference: "R-2026-006", entityId: siege.id, title: "Accident de travail en entrepôt", description: "Risque de chute ou de manutention dangereuse lors des opérations logistiques.", category: "HSE", probability: 2, impact: 5, status: "EN_TRAITEMENT", treatment: "REDUIRE", ownerId: admin.id, dueDate: days(25) },
    { reference: "R-2026-007", entityId: siege.id, title: "Défaillance d'un fournisseur critique", description: "Interruption de service d'un prestataire cloud sans plan de secours qualifié.", category: "FOURNISSEUR", probability: 3, impact: 4, status: "IDENTIFIE", treatment: "TRANSFERER", ownerId: manager.id, dueDate: days(40) },
    { reference: "R-2026-008", entityId: siege.id, title: "Décision d'investissement erronée", description: "Engagement financier important sur la base d'hypothèses non validées.", category: "STRATEGIQUE", probability: 2, impact: 4, status: "ACCEPTE", treatment: "ACCEPTER", ownerId: admin.id, dueDate: null },
    { reference: "R-2026-009", entityId: agence.id, title: "Hameçonnage ciblé", description: "Campagne de phishing visant les comptes à privilèges des équipes commerciales.", category: "CYBER", probability: 4, impact: 3, status: "EN_TRAITEMENT", treatment: "REDUIRE", ownerId: analyst.id, dueDate: days(10) },
    { reference: "R-2026-010", entityId: agence.id, title: "Restauration de sauvegarde défaillante", description: "Impossibilité de restaurer les données locales dans le délai cible.", category: "CYBER", probability: 2, impact: 5, status: "EN_ANALYSE", treatment: "REDUIRE", ownerId: analyst.id, dueDate: days(15) },
    { reference: "R-2026-011", entityId: agence.id, title: "Retard de soumission d'un appel d'offres", description: "Dossier incomplet ou validation tardive entraînant la perte d'un marché.", category: "OPERATIONNEL", probability: 3, impact: 2, status: "IDENTIFIE", treatment: "REDUIRE", ownerId: analyst.id, dueDate: days(18) },
    { reference: "R-2026-012", entityId: agence.id, title: "Sanction réglementaire", description: "Amende ou injonction d'une autorité de contrôle pour manquement documenté.", category: "CONFORMITE", probability: 1, impact: 5, status: "IDENTIFIE", treatment: "REDUIRE", ownerId: analyst.id, dueDate: days(-3) },
  ];

  const risks = {};
  for (const data of risksData) {
    const score = data.probability * data.impact;
    const risk = await prisma.risk.create({ data: { ...data, score, level: levelFromScore(score) } });
    risks[data.reference] = risk;
  }

  await prisma.control.createMany({
    data: [
      { reference: "C-2026-001", name: "Authentification multifacteur", description: "MFA obligatoire sur les comptes à privilèges et les accès distants.", type: "PREVENTIF", status: "EN_PLACE", riskId: risks["R-2026-001"].id, requirementId: req(iso, "A.5.15") },
      { reference: "C-2026-002", name: "Sauvegarde chiffrée quotidienne", description: "Sauvegarde quotidienne chiffrée avec rétention de 30 jours.", type: "PREVENTIF", status: "EN_PLACE", riskId: risks["R-2026-010"].id, requirementId: req(iso, "A.8.13") },
      { reference: "C-2026-003", name: "Revue trimestrielle des accès", description: "Campagne de revue des droits d'accès par les propriétaires métier.", type: "DETECTIF", status: "A_RENFORCER", riskId: risks["R-2026-001"].id, requirementId: req(iso, "A.5.15") },
      { reference: "C-2026-004", name: "Filtrage anti-hameçonnage", description: "Filtre de messagerie et analyse des liens suspects.", type: "PREVENTIF", status: "EN_PLACE", riskId: risks["R-2026-009"].id },
      { reference: "C-2026-005", name: "Test annuel du plan de reprise", description: "Exercice de restauration et de bascule sur site de secours.", type: "CORRECTIF", status: "A_DEFINIR", riskId: risks["R-2026-002"].id, requirementId: req(iso, "A.5.30") },
    ],
  });

  const actionsData = [
    { reference: "AC-2026-001", entityId: siege.id, title: "Déployer l'authentification multifacteur", description: "Généraliser la MFA aux comptes sensibles et aux accès distants.", type: "CORRECTIVE", status: "EN_COURS", priority: "CRITIQUE", progress: 40, ownerId: admin.id, riskId: risks["R-2026-001"].id, dueDate: days(15) },
    { reference: "AC-2026-002", entityId: siege.id, title: "Mettre à jour le registre des traitements", description: "Recenser les traitements manquants et valider les durées de conservation.", type: "CORRECTIVE", status: "A_FAIRE", priority: "HAUTE", progress: 0, ownerId: manager.id, riskId: risks["R-2026-003"].id, requirementId: req(rgpd, "ART. 30"), dueDate: days(-5) },
    { reference: "AC-2026-003", entityId: siege.id, title: "Former les collaborateurs au hameçonnage", description: "Campagne de sensibilisation et exercice de phishing simulé.", type: "PREVENTIVE", status: "TERMINEE", priority: "MOYENNE", progress: 100, ownerId: manager.id, riskId: risks["R-2026-009"].id, requirementId: req(iso, "A.6.3"), dueDate: days(-20), completedAt: days(-18) },
    { reference: "AC-2026-004", entityId: siege.id, title: "Élaborer un plan de reprise d'activité", description: "Documenter les scénarios, les RTO/RPO et les responsabilités.", type: "PREVENTIVE", status: "A_FAIRE", priority: "HAUTE", progress: 0, ownerId: admin.id, riskId: risks["R-2026-002"].id, requirementId: req(iso, "A.5.30"), dueDate: days(30) },
    { reference: "AC-2026-005", entityId: siege.id, title: "Auditer les accès aux données clients", description: "Contrôler les droits d'accès et supprimer les comptes obsolètes.", type: "CORRECTIVE", status: "EN_COURS", priority: "HAUTE", progress: 60, ownerId: auditor.id, riskId: risks["R-2026-001"].id, requirementId: req(iso, "A.5.15"), dueDate: days(7) },
    { reference: "AC-2026-006", entityId: siege.id, title: "Chiffrer les sauvegardes", description: "Mettre en place le chiffrement au repos et en transit des sauvegardes.", type: "PREVENTIVE", status: "TERMINEE", priority: "HAUTE", progress: 100, ownerId: admin.id, riskId: risks["R-2026-010"].id, requirementId: req(iso, "A.8.13"), dueDate: days(-10), completedAt: days(-9) },
    { reference: "AC-2026-007", entityId: siege.id, title: "Plan de continuité fournisseur", description: "Qualifier un fournisseur de secours et formaliser les engagements.", type: "PREVENTIVE", status: "A_FAIRE", priority: "MOYENNE", progress: 0, ownerId: manager.id, riskId: risks["R-2026-007"].id, dueDate: days(45) },
    { reference: "AC-2026-008", entityId: agence.id, title: "Sensibiliser l'agence au hameçonnage", description: "Former les commerciaux et tester les réflexes de signalement.", type: "PREVENTIVE", status: "EN_COURS", priority: "HAUTE", progress: 35, ownerId: analyst.id, riskId: risks["R-2026-009"].id, requirementId: req(iso, "A.6.3"), dueDate: days(12) },
    { reference: "AC-2026-009", entityId: agence.id, title: "Tester la restauration locale", description: "Réaliser un exercice de restauration des sauvegardes de l'agence.", type: "CORRECTIVE", status: "A_FAIRE", priority: "CRITIQUE", progress: 0, ownerId: analyst.id, riskId: risks["R-2026-010"].id, requirementId: req(iso, "A.8.13"), dueDate: days(3) },
    { reference: "AC-2026-010", entityId: agence.id, title: "Compléter le registre des traitements", description: "Documenter les traitements de prospection commerciale de l'agence.", type: "CORRECTIVE", status: "A_FAIRE", priority: "HAUTE", progress: 0, ownerId: analyst.id, riskId: risks["R-2026-012"].id, requirementId: req(rgpd, "ART. 30"), dueDate: days(-2) },
  ];

  await prisma.action.createMany({ data: actionsData });

  const siegeAssessmentPlan = [
    { framework: rgpd, reference: "ART. 5.1", status: "CONFORME", score: 100, evidence: "Politique de confidentialité approuvée par la direction.", assessedById: manager.id, daysAgo: 24 },
    { framework: rgpd, reference: "ART. 6", status: "PARTIEL", score: 50, evidence: "Bases légales documentées pour 70 % des traitements.", assessedById: manager.id, daysAgo: 20 },
    { framework: rgpd, reference: "ART. 7", status: "PARTIEL", score: 50, evidence: "Recueil du consentement à revoir sur le site web.", assessedById: manager.id, daysAgo: 20 },
    { framework: rgpd, reference: "ART. 13", status: "CONFORME", score: 100, evidence: "Mentions d'information présentes sur les formulaires.", assessedById: manager.id, daysAgo: 18 },
    { framework: rgpd, reference: "ART. 17", status: "NON_CONFORME", score: 0, evidence: "Procédure d'effacement non formalisée.", assessedById: manager.id, daysAgo: 16 },
    { framework: rgpd, reference: "ART. 30", status: "NON_CONFORME", score: 0, evidence: "Registre incomplet, 4 traitements manquants.", assessedById: manager.id, daysAgo: 12, riskId: risks["R-2026-003"].id },
    { framework: rgpd, reference: "ART. 32", status: "PARTIEL", score: 50, evidence: "MFA déployée partiellement, chiffrement en cours.", assessedById: admin.id, daysAgo: 8, riskId: risks["R-2026-001"].id },
    { framework: rgpd, reference: "ART. 33", status: "NON_EVALUE", score: 0 },
    { framework: rgpd, reference: "ART. 35", status: "NON_CONFORME", score: 0, evidence: "AIPD SIRH non réalisée.", assessedById: manager.id, daysAgo: 10, riskId: risks["R-2026-003"].id },
    { framework: iso, reference: "A.5.1", status: "PARTIEL", score: 50, evidence: "Politique existante mais non révisée depuis 2023.", assessedById: auditor.id, daysAgo: 15 },
    { framework: iso, reference: "A.5.7", status: "NON_EVALUE", score: 0 },
    { framework: iso, reference: "A.5.15", status: "PARTIEL", score: 50, evidence: "MFA partielle, revue des accès à renforcer.", assessedById: auditor.id, daysAgo: 14, riskId: risks["R-2026-001"].id },
    { framework: iso, reference: "A.5.24", status: "PARTIEL", score: 50, evidence: "Procédure d'incident formalisée, exercice non réalisé.", assessedById: auditor.id, daysAgo: 12 },
    { framework: iso, reference: "A.6.3", status: "CONFORME", score: 100, evidence: "Campagne de sensibilisation réalisée en 2026.", assessedById: auditor.id, daysAgo: 9, riskId: risks["R-2026-009"].id },
    { framework: iso, reference: "A.8.8", status: "NON_CONFORME", score: 0, evidence: "Délai de correction des vulnérabilités critiques dépassé.", assessedById: auditor.id, daysAgo: 7 },
    { framework: iso, reference: "A.8.13", status: "CONFORME", score: 100, evidence: "Sauvegardes chiffrées et test de restauration documenté.", assessedById: auditor.id, daysAgo: 6, riskId: risks["R-2026-010"].id },
    { framework: iso, reference: "A.8.16", status: "NON_EVALUE", score: 0 },
    { framework: iso, reference: "A.5.29", status: "PARTIEL", score: 50, evidence: "Dispositions partielles, à compléter avec le PRA.", assessedById: auditor.id, daysAgo: 5 },
    { framework: iso, reference: "A.5.30", status: "NON_CONFORME", score: 0, evidence: "Aucun test de bascule réalisé.", assessedById: auditor.id, daysAgo: 4, riskId: risks["R-2026-002"].id },
  ];

  const agenceAssessmentPlan = [
    { framework: rgpd, reference: "ART. 5.1", status: "PARTIEL", score: 50, evidence: "Politique connue mais déclinaison locale à formaliser.", assessedById: analyst.id, daysAgo: 9 },
    { framework: rgpd, reference: "ART. 30", status: "NON_CONFORME", score: 0, evidence: "Registre local des traitements incomplet.", assessedById: analyst.id, daysAgo: 6, riskId: risks["R-2026-012"].id },
    { framework: rgpd, reference: "ART. 32", status: "PARTIEL", score: 50, evidence: "Chiffrement partiel des postes commerciaux.", assessedById: analyst.id, daysAgo: 5 },
    { framework: iso, reference: "A.5.15", status: "PARTIEL", score: 50, evidence: "Revue des accès réalisée mais comptes partagés persistants.", assessedById: analyst.id, daysAgo: 4, riskId: risks["R-2026-009"].id },
    { framework: iso, reference: "A.8.13", status: "CONFORME", score: 100, evidence: "Sauvegardes locales quotidiennes vérifiées.", assessedById: analyst.id, daysAgo: 3, riskId: risks["R-2026-010"].id },
    { framework: iso, reference: "A.6.3", status: "PARTIEL", score: 50, evidence: "Sensibilisation en cours pour les équipes commerciales.", assessedById: analyst.id, daysAgo: 2 },
    { framework: iso, reference: "A.5.30", status: "NON_CONFORME", score: 0, evidence: "Aucun test de bascule sur le site de Dakar.", assessedById: analyst.id, daysAgo: 2 },
  ];

  const allRequirements = [...rgpd.requirements, ...iso.requirements];

  for (const entity of [siege, agence]) {
    const plan = entity.id === siege.id ? siegeAssessmentPlan : agenceAssessmentPlan;
    const planned = new Set(plan.map((item) => req(item.framework, item.reference)));

    for (const item of plan) {
      await prisma.complianceAssessment.create({
        data: {
          requirementId: req(item.framework, item.reference),
          entityId: entity.id,
          status: item.status,
          score: item.score,
          evidence: item.evidence ?? null,
          assessedById: item.assessedById ?? null,
          assessedAt: item.status === "NON_EVALUE" ? null : days(-item.daysAgo),
          riskId: item.riskId ?? null,
        },
      });
    }

    for (const requirement of allRequirements) {
      if (!planned.has(requirement.id)) {
        await prisma.complianceAssessment.create({
          data: { requirementId: requirement.id, entityId: entity.id, status: "NON_EVALUE", score: 0 },
        });
      }
    }
  }

  const auditSeed = [
    { entityId: siege.id, actor: admin, action: "CREATE", targetType: "RISK", targetId: risks["R-2026-001"].id, summary: "Création du risque R-2026-001 — Fuite de données clients", daysAgo: 32 },
    { entityId: siege.id, actor: manager, action: "ASSESS", targetType: "ASSESSMENT", summary: "Évaluation RGPD ART. 30 : Non conforme", daysAgo: 12 },
    { entityId: siege.id, actor: admin, action: "CREATE", targetType: "ACTION", summary: "Création de l'action AC-2026-001 — Déployer l'authentification multifacteur", daysAgo: 11 },
    { entityId: siege.id, actor: auditor, action: "ASSESS", targetType: "ASSESSMENT", summary: "Évaluation ISO/IEC 27001 A.5.15 : Partiellement conforme", daysAgo: 8 },
    { entityId: siege.id, actor: manager, action: "STATUS", targetType: "ACTION", summary: "Action AC-2026-003 passée en Terminée", daysAgo: 6 },
    { entityId: agence.id, actor: analyst, action: "CREATE", targetType: "RISK", targetId: risks["R-2026-009"].id, summary: "Création du risque R-2026-009 — Hameçonnage ciblé", daysAgo: 14 },
    { entityId: agence.id, actor: analyst, action: "ASSESS", targetType: "ASSESSMENT", summary: "Évaluation ISO/IEC 27001 A.8.13 : Conforme", daysAgo: 3 },
    { entityId: agence.id, actor: admin, action: "PERMISSION", targetType: "PERMISSION", summary: "Revue des permissions du rôle Analyste", daysAgo: 1 },
  ];

  for (const entry of auditSeed) {
    await prisma.auditLog.create({
      data: {
        entityId: entry.entityId,
        actorId: entry.actor.id,
        actorName: entry.actor.name,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId ?? null,
        summary: entry.summary,
        createdAt: days(-entry.daysAgo),
      },
    });
  }

  console.log("Seed terminé :");
  console.log("  - 2 entités (Siège — Abidjan, Agence — Dakar)");
  console.log("  - 4 utilisateurs (admin@demo-grc.local / Admin@2026!)");
  console.log(`  - 2 référentiels, ${allRequirements.length} exigences`);
  console.log(`  - ${risksData.length} risques, 5 contrôles, 10 actions`);
  console.log("  - permissions par rôle et journal d'audit de démonstration");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
