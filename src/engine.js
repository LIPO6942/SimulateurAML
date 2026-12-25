// ─── MOTEUR DE DÉTECTION & DÉCISION LCB-FT — 13 SCÉNARIOS RÉGLEMENTAIRES ────────
import { AML_SCENARIOS, PROFESSIONS_GROUPS, PAYS_RISQUE_ELEVE } from './scenariosConfig.js';
import { AGENCES_MAPPING, resolveAgencyInfo } from './agencesMapping.js';
import {
  resolveProfessionInfo,
  normalizeProfessionKey,
  REGTOOLS_CATEGORIES,
  REGTOOLS_NOMENCLATURE,
  EDI_TO_REGTOOLS_MAP,
  EDI_UNMAPPED_ORANGE,
  inferGroupFromStatusLabel
} from './professionsMapping.js';

export {
  AML_SCENARIOS,
  PROFESSIONS_GROUPS,
  PAYS_RISQUE_ELEVE,
  AGENCES_MAPPING,
  resolveAgencyInfo,
  resolveProfessionInfo,
  normalizeProfessionKey,
  REGTOOLS_CATEGORIES,
  REGTOOLS_NOMENCLATURE,
  EDI_TO_REGTOOLS_MAP,
  EDI_UNMAPPED_ORANGE,
  inferGroupFromStatusLabel
};

/**
 * Détermine le groupe d'activité socio-professionnel (g1, g2, g3, g4) à partir du STATUT professionnel
 */
export function getGroupe(activite = "", cProf = "") {
  const a = (activite || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  if (["faible", "g1", "groupe1"].includes(a)) return "faible";
  if (["moyen", "g2", "groupe2"].includes(a)) return "moyen";
  if (["retraite", "g3", "groupe3"].includes(a)) return "retraite";
  if (["eleve", "g4", "groupe4"].includes(a)) return "eleve";

  if (PROFESSIONS_GROUPS.groupe1.roles.some(r => a.includes(r.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""))) || a.includes("independant")) {
    return "faible"; // g1 (Élève, Étudiant, Sans prof, Travailleur indépendant)
  }
  if (PROFESSIONS_GROUPS.groupe3.roles.some(r => a.includes(r.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")))) {
    return "retraite"; // g3
  }
  if (PROFESSIONS_GROUPS.groupe4.roles.some(r => a.includes(r.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")))) {
    return "eleve"; // g4 (Chef d'entreprise, Prof libérale)
  }

  const profInfo = resolveProfessionInfo(activite, cProf);
  if (profInfo.groupe) {
    return profInfo.groupe;
  }
  return "moyen"; // g2 (Salarié, Fonctionnaire) par défaut
}

/**
 * Normalise un groupe vers les identifiants de scénarios (groupe1, groupe2, groupe3, groupe4)
 */
export function mapGroupeKey(groupe) {
  switch (groupe) {
    case "faible": return "groupe1";
    case "moyen": return "groupe2";
    case "retraite": return "groupe3";
    case "eleve": return "groupe4";
    default: return "groupe2";
  }
}

/**
 * Formate un montant numérique avec séparateur de milliers systématique (ex: 250 000 ou 4 050,431)
 */
export function formatAmountTN(val, decimals = null) {
  const num = Number(val || 0);
  if (isNaN(num)) return "0";
  const opts = { useGrouping: "always" };
  if (typeof decimals === "number") {
    opts.minimumFractionDigits = decimals;
    opts.maximumFractionDigits = decimals;
  } else if (num % 1 !== 0) {
    opts.minimumFractionDigits = 3;
    opts.maximumFractionDigits = 3;
  }
  return num.toLocaleString("fr-FR", opts);
}

/**
 * Conversion intelligente Millimes / DT
 */
export function parseMontantDT(val, defaultValue = 0) {
  if (val === undefined || val === null || val === "") return defaultValue;
  if (typeof val === "number") {
    // Si c'est déjà un grand nombre supérieur à 1 000 000 et pas un capital géant
    return val;
  }
  const clean = String(val).replace(/\s/g, "").replace(",", ".");
  const num = parseFloat(clean);
  if (isNaN(num)) return defaultValue;
  // Si le nombre semble être en millimes (ex: 5000000 millimes = 5000 DT)
  return num;
}

/**
 * Rétro-compatibilité pour l'UI des seuils dynamiques
 */
export const SEUILS = {
  ind2: {
    faible: { "RM/RF": 70000, "RE": 50000 },
    moyen: { "RM/RF": 150000, "RE": 100000 },
    retraite: { "RM/RF": 200000, "RE": 160000 },
    eleve: { "RM/RF": 500000, "RE": 250000 },
  },
  ind3: {
    faible: { "RM/RF": 1300, "RE": 800 },
    moyen: { "RM/RF": 3000, "RE": 1500 },
    retraite: { "RM/RF": 3500, "RE": 2500 },
    eleve: { "RM/RF": 7000, "RE": 3500 },
  },
  ind4: {
    faible: { "RM/RF": 30000, "RE": 20000 },
    moyen: { "RM/RF": 40000, "RE": 25000 },
    retraite: { "RM/RF": 60000, "RE": 40000 },
    eleve: { "RM/RF": 100000, "RE": 60000 },
  },
  ind5: {
    "RM/RF": 2,
    "RE": 1.25
  },
  ind8: {
    faible: 400000,
    moyen: 800000,
    retraite: 800000,
    eleve: 1000000,
  },
  ind10: {
    seuil: 5000,
    seuilCumul1An: 10000,
    seuilUnitaireMax: 5000
  }
};

const GRAVITE_SCORES = {
  critique: 10,
  haute: 5,
  moyenne: 2,
  basse: 1
};

export function calculateRiskScore(indicators) {
  const alertes = indicators.filter(ind => ind.alerte);
  const totalScore = alertes.reduce((sum, ind) => sum + (GRAVITE_SCORES[ind.gravite] || 0), 0);
  const maxScore = indicators.reduce((sum, ind) => sum + (GRAVITE_SCORES[ind.gravite] || 0), 0);
  const percentage = maxScore > 0 ? Math.min(100, Math.round((totalScore / maxScore) * 100)) : 0;

  let niveau = "basse";
  if (percentage >= 70) niveau = "critique";
  else if (percentage >= 40) niveau = "haute";
  else if (percentage >= 20) niveau = "moyenne";

  return {
    score: totalScore,
    percentage,
    niveau,
    alertesCount: alertes.length,
    details: alertes.map(ind => ({ id: ind.id, code: ind.code, label: ind.label, gravite: ind.gravite }))
  };
}

/**
 * Formate une profession brute (ex: "CHAUFFEUR DE TAXI", "MEDECIN (CABINET)") en libellé naturel humain
 */
export function formatProfessionHuman(profession = "", cProf = "") {
  return resolveProfessionInfo(profession, cProf).humanLabel;
}

/**
 * Retourne un nom court et naturel de produit pour les textes rédigés (ex: "contrat habitation", "contrat auto")
 */
export function shortProductLabel(productInfo = {}) {
  const code = (productInfo.codeBranche || "").toUpperCase();
  const nom = (productInfo.nomProduit || "").toUpperCase();
  switch (code) {
    case "A": return "contrat auto";
    case "B": return "contrat habitation";
    case "I": return "contrat incendie";
    case "M": return "contrat multirisques pro";
    case "C": return nom.includes("SAFER") ? "contrat voyage SAFER" : "contrat accident";
    case "N": return "contrat agricole";
    case "G": return "contrat santé";
    case "E": return "contrat épargne";
    case "P": return "contrat prévoyance";
    case "Q": return "contrat risques techniques";
    case "R": return "contrat RC";
    case "T": return "contrat transport";
    case "V": return "contrat emprunteur";
    default: return "contrat";
  }
}

/**
 * Extrait l'année et l'ancienneté (en années) d'une date jj/mm/aaaa ou aaaa-mm-jj
 */
export function extractSeniorityInfo(dateStr = "") {
  const s = String(dateStr || "").trim();
  if (!s) return null;
  let year = null;
  const frMatch = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (frMatch) year = parseInt(frMatch[3], 10);
  else if (isoMatch) year = parseInt(isoMatch[1], 10);
  else return null;
  const currentYear = new Date().getFullYear();
  if (isNaN(year) || year < 1970 || year > currentYear) return null;
  return { year, ageYears: currentYear - year };
}

/**
 * Sélectionne une formulation humaine de manière déterministe selon le dossier et variantSeed
 */
export function pickHumanVariant(variants = [], data = {}, tag = "") {
  const clean = variants.filter(Boolean);
  if (clean.length === 0) return "";
  const seedKey = `${data.police || ""}|${data.nom || ""}|${data.valeurFmt || ""}|${data.primeFmt || ""}|${tag}`;
  let hash = 2166136261;
  for (let i = 0; i < seedKey.length; i++) {
    hash ^= seedKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const idx = ((hash >>> 0) + Number(data.variantSeed || 0)) % clean.length;
  return clean[idx];
}

/**
 * Générateur automatisé des 3 livrables de décision pour un scénario donné :
 * 1) Raison de clôture (champ rouge obligatoire "Raison *")
 * 2) Note d'investigation
 * 3) Motif et argumentaire de déclaration de soupçon (CTAF / goAML)
 */
export function generateDecisionsForScenario(scenario, matchInfo, client) {
  const productInfo = resolveProductInfo(client);
  const nom = client.nom ? `${client.prenom ? client.prenom + ' ' : ''}${client.nom}` : "Sociétaire";
  const profession = client.activite || client.LIB_PROF || "Salarié";
  const risque = client.niveauRisque || "RM/RF";
  const police = client.police || client.N_POLICE || "En cours";
  const quittance = client.quittance || client.N_QUITTANCE || "";
  const rawAgence = client.agence || client.AGENCE || client.CODE_AGENCE || client.C_AGENCE || client["Canal de souscription"] || "";
  const agencyInfo = resolveAgencyInfo(rawAgence);
  const agence = agencyInfo.found
    ? `${agencyInfo.labelAvecDelegation} (code ${agencyInfo.code})`
    : (rawAgence ? agencyInfo.nomComplet : "Agence Principale");
  const primeDinars = Number(client.prime || 0);
  const primeFmt = client.primeFmt || (primeDinars > 0
    ? `${primeDinars.toLocaleString('fr-FR', { useGrouping: 'always', minimumFractionDigits: primeDinars % 1 !== 0 ? 3 : 0, maximumFractionDigits: 3 })} DT`
    : null);
  const effPol = client.effPol || client.EFF_POL || client.dateSouscription || "";
  const anciennete = extractSeniorityInfo(effPol);

  const profInfo = resolveProfessionInfo(profession, client.C_PROF || "");
  const profKyc = (profInfo.regToolsActivity && normalizeProfessionKey(profInfo.regToolsActivity) !== normalizeProfessionKey(profession))
    ? `${profInfo.regToolsActivity} (${profession})`
    : profession;
  const data = {
    nom,
    profession,
    professionKyc: profKyc,
    profNaturelle: profInfo.humanLabel,
    profRegTools: profInfo.regToolsActivity || profession,
    risque,
    police,
    quittance,
    agence,
    agenceShort: agencyInfo.found ? agencyInfo.labelAvecDelegation : agence,
    agenceInfo: agencyInfo,
    produit: productInfo.nomProduit,
    produitCourt: shortProductLabel(productInfo),
    isHabitation: productInfo.codeBranche === "B" || String(productInfo.nomProduit || "").toLowerCase().includes("habitation") || String(productInfo.nomProduit || "").toLowerCase().includes("beyti") || String(client.IMMAT || "").toUpperCase().trim() === "MAISON",
    codeBranche: productInfo.codeBranche,
    codeProduit: productInfo.codeProduit,
    libelleProduit: productInfo.libelleComplet,
    branche: productInfo.nomBranche,
    pays: client.pays || "Tunisie",
    valeurFmt: matchInfo.valeurFmt || `${matchInfo.valeur} TND`,
    valeurBienDinars: Number(client.valeurBien || 0),
    valeurBienFmt: client.valeurBien ? `${Number(client.valeurBien).toLocaleString('fr-FR', { useGrouping: 'always' })} TND` : null,
    primeDinars,
    primeFmt,
    effPol,
    anciennete,
    variantSeed: Number(client.variantSeed || 0),
    delai_jours: matchInfo.delai_jours,
    depasseSeuil: matchInfo.depasseSeuil,
    isFractionnement1An: !!matchInfo.isFractionnement1An,
    estCumulMultiContrats: !!client.estCumulMultiContrats,
    capitalContratFmt: client.capitalContratFmt || null,
    matchRule: matchInfo.rule
  };

  // 1. Raison de clôture (RegTools) - montant, seuil et profession en langage simple
  const metricLabels = {
    1: "capital assuré", 2: "prime versée", 3: "montant du rachat", 4: "pays contrôlé",
    5: "augmentation du capital assuré", 6: "montant du rachat", 7: "changements du bénéficiaire",
    8: "capital assuré", 9: "nombre de contrats", 10: "paiement en espèces",
    11: "capital assuré", 12: "cumul des primes vie", 13: "avance sur contrat"
  };
  const metricLabel = metricLabels[scenario.id] || "montant vérifié";
  const metricValue = matchInfo.valeurFmt || (matchInfo.valeur !== undefined ? `${matchInfo.valeur} DT` : "valeur vérifiée");
  const thresholdValue = Number(matchInfo.rule?.seuilDT || (matchInfo.rule?.seuilMillimes ? matchInfo.rule.seuilMillimes / 1000 : 0));
  const thresholdSentence = thresholdValue > 0
    ? `Le seuil de référence applicable est de ${formatAmountTN(thresholdValue)} DT.`
    : "";
  const metricFact = `${metricLabel} : ${metricValue}`;
  const professionCloture = data.profRegTools || data.profNaturelle || profession;
  const produitCloture = data.produit || data.produitCourt || "contrat concerné";
  const complementFact = [1, 5, 8, 11].includes(scenario.id) && primeFmt
    ? `; prime payée : ${primeFmt}`
    : ([2, 12].includes(scenario.id) && data.capitalContratFmt ? `; capital assuré : ${data.capitalContratFmt}` : "");
  const closureContextFacts = [];
  const modeReglement = client.MODE_PAIEMENT || client.modePaiement || (String(client.M || "") === "1" ? "Espèces" : "");
  if (modeReglement) closureContextFacts.push(`mode de règlement : ${modeReglement}`);
  if (data.anciennete && data.anciennete.ageYears >= 1) {
    closureContextFacts.push(`contrat en vigueur depuis ${data.anciennete.year}`);
  }
  if (!data.isHabitation && data.valeurBienFmt) {
    closureContextFacts.push(`valeur déclarée du bien : ${data.valeurBienFmt}`);
  }
  const contextFactsText = closureContextFacts.slice(0, 2).join("; ");
  const contextSuffix = contextFactsText ? `; ${contextFactsText}` : "";
  const closureContext = { police, nom, valeurFmt: metricValue, primeFmt, variantSeed: data.variantSeed };
  const raisonCloture = pickHumanVariant([
    `Après contrôle, ${metricFact}${complementFact} sur le produit ${produitCloture}${contextSuffix}.${thresholdSentence ? ` ${thresholdSentence}` : ""} Le montant, le contrat et l'activité déclarée (${professionCloture}) sont examinés ensemble; les informations concordent et le dossier peut être clôturé sans suite.`,
    `Le dossier associe ${metricFact}${complementFact} au produit ${produitCloture}${contextSuffix}. Rapprochés du profil professionnel (${professionCloture}), ces éléments concordent avec les informations client; clôture sans suite.`,
    `L'analyse croise ${metricFact}${complementFact} avec le produit ${produitCloture}${contextSuffix} et l'activité déclarée (${professionCloture}). Pris ensemble, les éléments renseignés ne montrent pas d'incohérence; rien à signaler.`,
    `Pour le produit ${produitCloture}, ${metricFact}${complementFact}${contextSuffix}. La décision tient compte du montant, des données contractuelles et du profil professionnel (${professionCloture}); clôture sans suite.`
  ], closureContext, `CLOTURE_SIMPLE_${scenario.code || scenario.id}`);

  // 2. Note d'investigation (RegTools) - détaillée avec produit contracté et agence mappée
  const noteInvestigation = scenario.noteInvestigationTemplate
    ? scenario.noteInvestigationTemplate(data, matchInfo.rule || {})
    : `1. OBJET DU CONTRÔLE & PRODUIT : Alerte sur le contrat ${data.libelleProduit || data.produit} (Police n°${police}, ${agence}) au titre du scénario ${scenario.description}.\n2. ANALYSE KYC : ${nom} (${profession}), risque ${risque}.\n3. DILIGENCES : Contrôle documentaire et conformité des garanties souscrites au titre du produit ${data.produit}.`;

  // 3. Déclaration de soupçon (CTAF / goAML)
  // S'il n'y a pas lieu de déclarer (clôture ou faux positif), afficher explicitement la mention requise
  const doitDeclarer = client.decision === "DECLARATION_SOUPCON" || client.doitDeclarer === true;

  const motifSoupcon = doitDeclarer
    ? `DÉCLARATION DE SOUPÇON (Réf. : CTAF — Loi organique n°2015-26 modifiée par n°2019-09, art. 125 ; Règlement CGA n°02/2019, dont l'avenant du 27 juin 2025 étend le périmètre au financement de la prolifération des armes; arts. 5, 12-13 sont pertinents selon les faits)

1. EXPOSÉ FACTUEL :
Le sociétaire ${nom}, exerçant la profession de ${profession} (profil de risque: ${risque}), a initié une opération sur le contrat ${data.libelleProduit || data.produit} n°${police} (${agence}) déclenchant le scénario réglementaire "${scenario.description}".
Montant / Donnée constatée : ${data.valeurFmt}.

2. ANALYSE DU SOUPÇON & INCOHÉRENCES KYC :
- Incompatibilité caractérisée entre la surface financière apparente du souscripteur et l'importance économique de l'opération sur le produit ${data.produit}.
- Anomalie de comportement au regard des typologies de blanchiment d'argent dans le secteur des assurances (contournement des seuils, absence de justification probante de l'origine économique des fonds, risque de prête-nom).

3. QUALIFICATION JURIDIQUE & RECOMMANDATION :
Conformément à l'article 125 de la Loi organique n°2015-26, modifiée par la loi organique n°2019-09, une opération suspecte doit être déclarée à la CTAF. Les articles 12 et 13 du Règlement CGA n°02/2019 prévoient l'examen des opérations inhabituelles, puis la suspension temporaire de l'opération non réalisée et sa déclaration lorsqu'un soupçon est retenu.`
    : `Il n'y a pas lieu de déclarer pour ce cas.

Au vu des informations disponibles sur le client, le produit et l'opération, aucun élément de soupçon n'a été identifié à ce stade; le criblage des listes et mesures de gel liés au FPADM (financement de la prolifération des armes de destruction massive) n'est réputé réalisé que s'il est documenté dans le dossier. L'opération sur le contrat ${data.libelleProduit || data.produit} présente une justification économique avérée et ne fait pas apparaître, au vu des éléments examinés, de soupçon justifiant une déclaration à la CTAF à ce stade (art. 125 de la Loi organique n°2015-26 modifiée par n°2019-09 ; arts. 12-13 du Règlement CGA n°02/2019).`;

  return {
    raisonCloture,
    noteInvestigation,
    motifSoupcon,
    produitContracte: data.produit,
    codeProduit: data.codeProduit,
    doitDeclarer
  };
}

/**
 * Référentiel de mapping officiel des Branches et Compagnies / Produits d'assurance
 * Intègre l'ensemble des branches :
 * - C_BR = 'A' : Automobile (MONO, FLOTTE)
 * - C_BR = 'B' : Habitation (BEYTI 271-277)
 * - C_BR = 'I' : Incendie & Pertes d'exploitation (INC 300, Risques Simples & Industriels)
 * - C_BR = 'M' : Multirisques Professionnelles (MULTI_PROF 280, MAPL 1 & 2)
 * - C_BR = 'C' : Accidents Corporels & Assistance Voyage (ACCIDENT 208, SAFER 211-213, PRIV_PROF 210)
 * - C_BR = 'N' : Risques Agricoles (Agricole 350)
 * - C_BR = 'G' : Santé & Maladie (MALA_INDIV 400, MALA_GRPE 401)
 * - C_BR = 'E' : Épargne & Assurance Vie (EPARGNE 600-604)
 */
export const BRANCHES_MAPPING = {
  A: {
    code: "A",
    nom: "Automobile",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      { n_cie: "10", lib_cie: "MONOBRANCHE", lib_branche: "Auto standard / Mono" },
      { n_cie: "17", lib_cie: "AUTO_FLOTTE", lib_branche: "Flotte Automobile" },
      { n_cie: "210", lib_cie: "AUTO_SPECIF", lib_branche: "Véhicules professionnels" }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  B: {
    code: "B",
    nom: "Habitation / Multirisque Habitation (MRH - BEYTI)",
    branche: "Non-Vie",
    source_system: "auto",
    cies: [
      { n_cie: "271", lib_cie: "BEYTI_PLUS", lib_branche: "Formule Plus" },
      { n_cie: "272", lib_cie: "BEYTI_CONF", lib_branche: "Formule Confort" },
      { n_cie: "273", lib_cie: "BEYTI_IMME", lib_branche: "Immeuble / Propriétaire" },
      { n_cie: "274", lib_cie: "BEYTI_CHIC", lib_branche: "Formule Haut de Gamme" },
      { n_cie: "276", lib_cie: "BEYTI_ASSU", lib_branche: "Formule Essentielle" },
      { n_cie: "277", lib_cie: "BEYTI_FORM", lib_branche: "Multirisque Standard" }
    ],
    scenarios: ["SCEN_08", "SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  I: {
    code: "I",
    nom: "Incendie & Pertes d'exploitation (INC)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      {
        n_cie: "300",
        lib_cie: "INC",
        lib_branches: [
          "RISQUES SIMPLES", "Risques simples (TD)", "RISQUES INDUSTRIELS",
          "Perte d'exploitation apres incend", "Forfait incendie", "INCENDIE FORFAIT",
          "Incendie crédit", "INCENDIE INDUSTRIELS", "Incendie Crédit AC&PL",
          "Incendie Risque Simple", "Incendie Crédit Activité Indust"
        ]
      }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  M: {
    code: "M",
    nom: "Multirisques Professionnelles (MAPL)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      {
        n_cie: "280",
        lib_cie: "MULTI_PROF",
        lib_branches: [
          "Forfait", "MAPL Formule 1", "MULTIRISQUES", "MAPL Formule 2"
        ]
      }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  C: {
    code: "C",
    nom: "Accidents Corporels & Assistance Voyage (SAFER)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      { n_cie: "205", lib_cie: "vi_sco_ext", lib_branche: "Vie Scolaire Extra-scolaire" },
      { n_cie: "206", lib_cie: "AGRICO_IAC", lib_branche: "Agricoles Individuelle Accident" },
      { n_cie: "207", lib_cie: "PF_IND_ACC", lib_branche: "Pack Foyer / Classe des Professions" },
      { n_cie: "208", lib_cie: "ACCIDENT", lib_branche: "Individuelle Accident (Classes 1-4, Forfait, Annuel)" },
      { n_cie: "209", lib_cie: "PRIV_TRAJ", lib_branche: "Accident Trajet & Vie Privée" },
      { n_cie: "210", lib_cie: "PRIV_PROF / INDIV_ACC", lib_branche: "Accidents Professionnels & Privés" },
      { n_cie: "211", lib_cie: "SAFER_IND", lib_branche: "Assistance Voyage SAFER Individuel (7j-180j / Omra / Annuel)" },
      { n_cie: "212", lib_cie: "SAFER_GPE", lib_branche: "Assistance Voyage SAFER Groupe" },
      { n_cie: "213", lib_cie: "SAFER_FAM", lib_branche: "Assistance Voyage SAFER Famille" }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  N: {
    code: "N",
    nom: "Risques Agricoles",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      { n_cie: "350", lib_cie: "Agricole", lib_branche: "Agricole Forfait & Cultures" }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  G: {
    code: "G",
    nom: "Santé & Maladie (Groupe / Individuel)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      { n_cie: "400", lib_cie: "MALA_INDIV", lib_branche: "Maladie Individuelle" },
      { n_cie: "401", lib_cie: "MALA_GRPE", lib_branche: "Maladie Groupe / Entreprise" }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  E: {
    code: "E",
    nom: "Épargne & Assurance Vie",
    branche: "Vie",
    source_system: "vie encaissement",
    cies: [
      { n_cie: "600", lib_cie: "EPARGNE_PROJ", lib_branche: "Épargne Projet" },
      { n_cie: "601", lib_cie: "EPARGNE_RET", lib_branche: "Épargne Retraite" },
      { n_cie: "602", lib_cie: "EPARGNE_TRAN", lib_branche: "Épargne Transmission" },
      { n_cie: "603", lib_cie: "EPARGNE_ETUD", lib_branche: "Épargne Études" },
      { n_cie: "604", lib_cie: "EPARGNE_INVE", lib_branche: "Épargne Investissement" }
    ],
    scenarios: ["SCEN_03", "SCEN_05", "SCEN_06", "SCEN_07", "SCEN_09", "SCEN_10", "SCEN_11", "SCEN_12", "SCEN_13", "SCEN_04"]
  },
  P: {
    code: "P",
    nom: "Prévoyance & Décès (PREV / IDR)",
    branche: "Vie",
    source_system: "vie encaissement",
    cies: [
      { n_cie: "650", lib_cie: "PREVOYANC", lib_branche: "Prévoyance Individuelle" },
      { n_cie: "655", lib_cie: "PREV_MIXTE", lib_branche: "Prévoyance Mixte" },
      { n_cie: "656", lib_cie: "PREVOYA_ES", lib_branche: "Prévoyance Entreprise" },
      { n_cie: "660", lib_cie: "Coll_Deces", lib_branche: "Contrat Collectif Décès" },
      { n_cie: "665", lib_cie: "IDR", lib_branche: "Contrat IDR (Indemnités Départ Retraite)" }
    ],
    scenarios: ["SCEN_07", "SCEN_10", "SCEN_04", "SCEN_01", "SCEN_02"]
  },
  Q: {
    code: "Q",
    nom: "Risques Techniques (TRC, BDM, Engins)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      { n_cie: "260", lib_cie: "BDM", lib_branche: "Bris de Machines" },
      { n_cie: "261", lib_cie: "TRC", lib_branche: "Tous Risques Chantier" },
      { n_cie: "263", lib_cie: "TRI", lib_branche: "Tous Risques Informatiques" },
      { n_cie: "267", lib_cie: "TRE", lib_branche: "Tous Risques Montage & Essais" },
      { n_cie: "268", lib_cie: "EDC", lib_branche: "Engins de Chantier" }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  R: {
    code: "R",
    nom: "Responsabilité Civile & Risques Divers (RC, Décennale, Vol, DDE)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      { n_cie: "220", lib_cie: "VOL", lib_branche: "Risques Divers - Vol" },
      { n_cie: "230", lib_cie: "RC", lib_branche: "Responsabilité Civile (Professionnelle, Chef de famille, Entreprises)" },
      { n_cie: "231", lib_cie: "DECENNALE", lib_branche: "RC Décennale Constructeurs" },
      { n_cie: "240", lib_cie: "DDE", lib_branche: "Dégâts des Eaux" },
      { n_cie: "250", lib_cie: "BDG", lib_branche: "Bris de Glaces" },
      { n_cie: "290", lib_cie: "RC_COMPT", lib_branche: "RC Experts-Comptables & Commissaires aux comptes" }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  T: {
    code: "T",
    nom: "Transport & Plaisance (Facultés & Corps)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    cies: [
      { n_cie: "500", lib_cie: "FAC_VOYAGE", lib_branche: "Facultés au Voyage (Maritimes, Aériens, Terrestres)" },
      { n_cie: "501", lib_cie: "FAC_ABONN", lib_branche: "Facultés à l'Abonnement (Police Flottante)" },
      { n_cie: "502", lib_cie: "TRANS_FORF", lib_branche: "Transport Forfait Terrestre" },
      { n_cie: "503", lib_cie: "ASS_PLAISA", lib_branche: "Assurance Plaisance & Corps de navires" }
    ],
    scenarios: ["SCEN_01", "SCEN_02", "SCEN_04", "SCEN_10"]
  },
  V: {
    code: "V",
    nom: "Temporaire Décès Dégressif & Assurance Emprunteur (TD_DEGRESS / Conventions)",
    branche: "Vie",
    source_system: "vie encaissement",
    cies: [
      {
        n_cie: "700",
        lib_cie: "TD_DEGRESS",
        lib_branches: [
          "VIE", "FORFAIT", "SANS FRANCHISE", "Franchise 1 à 3 mois", "Franchise 4 mois",
          "Franchise 5 mois", "Franchise 6 mois", "Franchise 7 mois", "Franchise 8 mois",
          "Franchise 9 mois", "Franchise 10 mois", "Franchise 11 mois", "Franchise 12 mois",
          "Franchise 24 mois", "Franchise 36 mois", "Franchise 60 mois", "Franchise 84 mois",
          "BENEFICIAIRE CLIENTS DE LA BNA", "BENEFICIAIRE EMPLOYE DE LA BNA",
          "BENEFICIAIRE SONEDE", "BENEFICIAIRE OMMP", "BENEFICIAIRE RNTA",
          "BENEFICIAIRE Amicale OACA", "BENEFICIAIRE CNRPS", "BENEF MINIST EDUCAT & FORMATION",
          "BENEFICIAIRE ONAS"
        ]
      },
      {
        n_cie: "701",
        lib_cie: "PREVOYANCE",
        lib_branches: ["FORFAIT"]
      }
    ],
    scenarios: ["SCEN_01", "SCEN_07", "SCEN_10", "SCEN_11", "SCEN_04"]
  }
};

/**
 * Fonction universelle de détection et normalisation de branche
 */
export function detectBranchAndSystem(profile = {}) {
  const cBr = (profile.C_BR || profile.c_br || "").toUpperCase().trim();
  const nCie = String(profile.N_CIE ?? profile.n_cie ?? "").trim();
  const libCie = (profile.LIB_CIE || profile.lib_cie || "").toUpperCase().trim();
  const libBranche = (profile.LIB_BRANCHE || profile.LIB_BRAN || profile.lib_branche || "").toUpperCase().trim();
  const libProduitNorm = (profile.LIB_PRODUIT || profile.lib_produit || profile.PRODUIT || profile["Type de contrat"] || profile.type_de_contrat || "")
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

  // 1. Détection directe par code C_BR
  if (cBr && BRANCHES_MAPPING[cBr]) {
    const m = BRANCHES_MAPPING[cBr];
    return {
      code: m.code,
      nom: m.nom,
      branche: m.branche,
      source_system: m.source_system,
      isVie: m.branche === "Vie",
      isHabitation: m.code === "B",
      isNonVieIrds: m.branche === "Non-Vie"
    };
  }

  // 2. Détection par N_CIE, LIB_CIE ou libellé Vie explicite (ex: "Epargne Individuelle")
  if (
    ["600", "601", "602", "603", "604"].includes(nCie) ||
    libCie.includes("EPARGNE") ||
    (libCie.includes("VIE") && !libCie.includes("VI_SCO")) ||
    libProduitNorm.includes("EPARGNE") ||
    libProduitNorm.includes("CAPITALISATION")
  ) {
    const m = BRANCHES_MAPPING.E;
    return { code: "E", nom: m.nom, branche: "Vie", source_system: profile.source_system || "vie encaissement", isVie: true, isHabitation: false, isNonVieIrds: false };
  }

  if (["650", "655", "656", "660", "665"].includes(nCie) || libCie.includes("PREVOY") || libCie.includes("COLL_DECES") || libCie.includes("IDR")) {
    const m = BRANCHES_MAPPING.P;
    return { code: "P", nom: m.nom, branche: "Vie", source_system: "vie encaissement", isVie: true, isHabitation: false, isNonVieIrds: false };
  }

  if (["260", "261", "263", "267", "268"].includes(nCie) || libCie.includes("TRC") || libCie.includes("BDM") || libCie.includes("TRI") || libCie.includes("TRE") || libCie.includes("EDC")) {
    const m = BRANCHES_MAPPING.Q;
    return { code: "Q", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (["220", "230", "231", "240", "250", "290"].includes(nCie) || libCie.includes("DECENNALE") || libCie.includes("RC") || libCie.includes("VOL") || libCie.includes("DDE") || libCie.includes("BDG")) {
    const m = BRANCHES_MAPPING.R;
    return { code: "R", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (["500", "501", "502", "503"].includes(nCie) || libCie.includes("FAC_") || libCie.includes("TRANS_") || libCie.includes("PLAISA") || libCie.includes("VOYAG")) {
    const m = BRANCHES_MAPPING.T;
    return { code: "T", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (["700", "701"].includes(nCie) || libCie.includes("TD_DEGRESS") || cBr === "V") {
    const m = BRANCHES_MAPPING.V;
    return { code: "V", nom: m.nom, branche: "Vie", source_system: "vie encaissement", isVie: true, isHabitation: false, isNonVieIrds: false };
  }

  if (["271", "272", "273", "274", "276", "277"].includes(nCie) || libCie.includes("BEYTI") || libCie.includes("HABIT")) {
    const m = BRANCHES_MAPPING.B;
    return { code: "B", nom: m.nom, branche: "Non-Vie", source_system: "auto", isVie: false, isHabitation: true, isNonVieIrds: true };
  }

  if (nCie === "300" || libCie.includes("INC")) {
    const m = BRANCHES_MAPPING.I;
    return { code: "I", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (nCie === "280" || libCie.includes("MULTI_PROF") || libCie.includes("MAPL")) {
    const m = BRANCHES_MAPPING.M;
    return { code: "M", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (["205", "206", "207", "208", "209", "210", "211", "212", "213"].includes(nCie) ||
    libCie.includes("ACCIDENT") || libCie.includes("SAFER") || libCie.includes("PRIV_TRAJ") || libCie.includes("INDIV_ACC") || libCie.includes("PRIV_PROF") || libCie.includes("VI_SCO")) {
    const m = BRANCHES_MAPPING.C;
    return { code: "C", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (nCie === "350" || libCie.includes("AGRICOLE")) {
    const m = BRANCHES_MAPPING.N;
    return { code: "N", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (["400", "401"].includes(nCie) || libCie.includes("MALA") || libCie.includes("SANTE")) {
    const m = BRANCHES_MAPPING.G;
    return { code: "G", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (["10", "17"].includes(nCie) || libCie.includes("MONO") || libCie.includes("FLOTTE") || libCie.includes("AUTO")) {
    const m = BRANCHES_MAPPING.A;
    return { code: "A", nom: m.nom, branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
  }

  if (String(profile.source_system || "").toLowerCase().includes("vie") || String(profile.branche || "").toLowerCase() === "vie") {
    const m = BRANCHES_MAPPING.E;
    return { code: "E", nom: m.nom, branche: "Vie", source_system: profile.source_system || "vie encaissement", isVie: true, isHabitation: false, isNonVieIrds: false };
  }

  // Par défaut Non-Vie / Auto/Irds
  return { code: "A", nom: "Non-Vie / Auto/IRDS", branche: "Non-Vie", source_system: "Auto/Irds", isVie: false, isHabitation: false, isNonVieIrds: true };
}

/**
 * Résolution précise du produit contracté à partir du mapping (C_BR, N_CIE, C_PRODUIT, LIB_CIE, LIB_BRANCHE, etc.)
 */
export function resolveProductInfo(profile = {}) {
  const cBr = (profile.C_BR || profile.c_br || "").toUpperCase().trim();
  const nCie = String(profile.N_CIE ?? profile.n_cie ?? "").trim();
  const cProd = String(profile.C_PRODUIT ?? profile.c_produit ?? profile.CODE_PRODUIT ?? profile.code_produit ?? profile.N_PRODUIT ?? profile.n_produit ?? "").trim();
  const libCie = (profile.LIB_CIE || profile.lib_cie || "").toUpperCase().trim();
  const libBranche = (profile.LIB_BRANCHE || profile.LIB_BRAN || profile.lib_branche || "").toUpperCase().trim();
  const libProduit = (profile.LIB_PRODUIT || profile.lib_produit || profile.PRODUIT || profile.produit || profile["Type de contrat"] || profile.type_de_contrat || "").trim();

  // 1. Recherche directe par code compagnie / produit (N_CIE ou C_PRODUIT) dans toutes les branches
  const searchCode = cProd || nCie;
  if (searchCode) {
    for (const b of Object.values(BRANCHES_MAPPING)) {
      const matchedCie = b.cies?.find(c => String(c.n_cie).trim() === searchCode);
      if (matchedCie) {
        let formula = "";
        if (typeof matchedCie.lib_branche === "string") {
          formula = matchedCie.lib_branche;
        } else if (Array.isArray(matchedCie.lib_branches)) {
          formula = matchedCie.lib_branches[0];
        }
        const nomProduit = formula ? `${b.nom.split('(')[0].trim()} (${formula})` : (matchedCie.lib_cie || b.nom);
        return {
          codeProduit: searchCode,
          codeBranche: b.code,
          nomProduit: nomProduit,
          libelleComplet: `${b.nom.split('(')[0].trim()} - ${formula || matchedCie.lib_cie} (Code ${searchCode})`,
          nomBranche: b.nom,
          branche: b.branche,
          source_system: b.source_system
        };
      }
    }
  }

  // 2. Si un libellé produit explicite est fourni
  if (libProduit) {
    const branchInfo = detectBranchAndSystem(profile);
    const hasNumericCode = !!searchCode && /^\d+$/.test(searchCode);
    return {
      codeProduit: searchCode || branchInfo.code,
      codeBranche: branchInfo.code,
      nomProduit: libProduit,
      libelleComplet: `${libProduit}${hasNumericCode ? ` (Code ${searchCode})` : ''}`,
      nomBranche: branchInfo.nom,
      branche: branchInfo.branche,
      source_system: branchInfo.source_system
    };
  }

  // 3. Recherche par LIB_CIE ou LIB_BRANCHE dans les cies
  if (libCie || libBranche) {
    for (const b of Object.values(BRANCHES_MAPPING)) {
      for (const cie of (b.cies || [])) {
        const cieMatch = libCie && cie.lib_cie && (cie.lib_cie.toUpperCase().includes(libCie) || libCie.includes(cie.lib_cie.toUpperCase()));
        let branchMatch = false;
        let matchedFormula = "";
        if (libBranche) {
          if (typeof cie.lib_branche === "string" && (cie.lib_branche.toUpperCase().includes(libBranche) || libBranche.includes(cie.lib_branche.toUpperCase()))) {
            branchMatch = true;
            matchedFormula = cie.lib_branche;
          } else if (Array.isArray(cie.lib_branches)) {
            const found = cie.lib_branches.find(lb => lb.toUpperCase().includes(libBranche) || libBranche.includes(lb.toUpperCase()));
            if (found) {
              branchMatch = true;
              matchedFormula = found;
            }
          }
        }
        if (cieMatch || branchMatch) {
          const formula = matchedFormula || (typeof cie.lib_branche === 'string' ? cie.lib_branche : cie.lib_cie);
          const nomProduit = formula ? `${b.nom.split('(')[0].trim()} (${formula})` : b.nom;
          return {
            codeProduit: cie.n_cie || searchCode || b.code,
            codeBranche: b.code,
            nomProduit: nomProduit,
            libelleComplet: `${b.nom.split('(')[0].trim()} - ${formula} (Réf. ${cie.n_cie})`,
            nomBranche: b.nom,
            branche: b.branche,
            source_system: b.source_system
          };
        }
      }
    }
  }

  // 4. Détection par branche générale via detectBranchAndSystem
  const branchInfo = detectBranchAndSystem(profile);
  const branchName = branchInfo.nom ? branchInfo.nom.split('(')[0].trim() : "Assurance";
  const defaultCie = BRANCHES_MAPPING[branchInfo.code]?.cies?.[0];
  const defaultFormula = defaultCie ? (typeof defaultCie.lib_branche === 'string' ? defaultCie.lib_branche : defaultCie.lib_cie) : "";
  const nomProduit = defaultFormula ? `${branchName} (${defaultFormula})` : branchName;

  return {
    codeProduit: searchCode || (defaultCie ? defaultCie.n_cie : branchInfo.code),
    codeBranche: branchInfo.code,
    nomProduit: nomProduit,
    libelleComplet: `${nomProduit}${searchCode ? ` (Code ${searchCode})` : ''}`,
    nomBranche: branchInfo.nom,
    branche: branchInfo.branche,
    source_system: branchInfo.source_system
  };
}

function parseDateFRorISO(val) {
  const s = String(val || "").trim();
  if (!s) return null;
  const fr = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (fr) {
    const d = new Date(Number(fr[3]), Number(fr[2]) - 1, Number(fr[1]));
    return isNaN(d.getTime()) ? null : d;
  }
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const d = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

/**
 * Moteur principal : évalue un profil ou une transaction contre les 13 scénarios
 */
export function checkAlert(profile = {}) {
  const groupeSlug = profile.groupeOverride
    ? getGroupe(profile.groupeOverride)
    : getGroupe(profile.statutProfessionnel || profile.activite || profile.LIB_PROF || "salarié", profile.C_PROF || "");
  const groupeKey = mapGroupeKey(groupeSlug);
  const isRisqueEleve = profile.niveauRisque === "RE" || profile.riskValue === "Risque Elevé" || !!profile.niveauRisqueElevé;
  const risqueLabel = isRisqueEleve ? "RE" : "RM/RF";

  // Normalisation des colonnes du système de gestion (C_BR, N_CIE, LIB_CIE, N_BRA, LIB_BRANCHE)
  const cBr = (profile.C_BR || profile.c_br || "").toUpperCase().trim();
  const nCie = String(profile.N_CIE ?? profile.n_cie ?? "").trim();
  const libCie = (profile.LIB_CIE || profile.lib_cie || "").toUpperCase().trim();
  const libBranche = (profile.LIB_BRANCHE || profile.LIB_BRAN || profile.lib_branche || "").toUpperCase().trim();

  // Détection automatique de la branche et du système source (A, B, C, I, M, N, G, E)
  const branchInfo = detectBranchAndSystem(profile);
  const isAuto = branchInfo.code === "A";
  const isHabitationBayti = branchInfo.isHabitation;
  const isVieEpargne = branchInfo.isVie;
  const isNonVieIrds = branchInfo.isNonVieIrds;

  let sourceSys = (profile.source_system || "").toLowerCase();
  if (!sourceSys) {
    sourceSys = branchInfo.source_system.toLowerCase();
  }

  const modifType = (profile.modification_type || profile.typeOperation || "").toLowerCase();

  // Capital Non-Vie (Auto/IRDS ou Multirisque Habitation)
  const rawMaxCap = profile.capitalAssure ?? profile.MAX_CAP ?? profile.max_cap ?? profile.VAL_VENTE ?? profile.val_vente ?? 0;
  const capNonVie = Number(rawMaxCap);
  // Prime Non-Vie
  const primeNonVie = Number(profile.prime ?? profile.PRIME_ENCAIS ?? profile.prime_encais ?? 0);
  // Rachat Vie
  const rachatVie = Number(profile.valeurRachat || profile.capital || 0);
  // Augmentation ratio
  const ratioAugment = Number(profile.augmentationCapital || (profile.capital && profile.Capital_previous ? profile.capital / profile.Capital_previous : 0));
  // Capital Vie (fin de contrat)
  const isVieTx = isVieEpargne || sourceSys.includes("vie") || !!profile.produitVie;
  const capVieFin = Number(profile.capitalAssureVie ?? profile.Capital_fin_contrat ?? (isVieTx ? capNonVie : 0));
  // Primes cumulées Vie
  const primesVieTotales = Number(profile.primesVieTotales || profile["montant total des primes versees"] || (isVieTx ? primeNonVie : 0));
  // Espèces : ne jamais considérer un virement/chèque/prélèvement comme espèces
  const modePaiement = String(profile.MODE_PAIEMENT || profile.mode_paiement || profile.modePaiement || profile.M || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
  const isModeNonCash = /^(VIREMENT|CHEQUE|PRELEVEMENT|CARTE|TPE|TRAITE|EFFET|BANCAIRE|AUTRE)/.test(modePaiement);
  const isModeEspeces = !isModeNonCash && (modePaiement.startsWith("ESPEC") || modePaiement === "CASH" || modePaiement === "LIQUIDE" || modePaiement === "1" || !!profile.isEspeces);
  const especes = isModeNonCash
    ? 0
    : Number(profile.paiementEspeces || profile.amount || profile.montant || (isModeEspeces ? primeNonVie : 0));

  const indicators = [];

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. SCÉNARIO 01 : Somme des capitaux assuré supérieur à (non vie)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[0];
    const isTrigger = !isVieTx && (sourceSys.includes("auto") || sourceSys.includes("irds") || isNonVieIrds || profile.typeOperation === "souscription" || !sourceSys);
    const rule = scen.sousRegles.find(r => r.groupe === groupeKey && r.risqueEleve === isRisqueEleve) || scen.sousRegles[2];
    const isAlert = isTrigger && (capNonVie > rule.seuilDT || capNonVie > rule.seuilMillimes);
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeur: capNonVie, valeurFmt: `${formatAmountTN(capNonVie)} DT`, rule }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: `Seuil ${formatAmountTN(rule.seuilDT)} DT (${rule.label})`,
      valeurs: `${formatAmountTN(capNonVie)} DT`,
      seuil: `${formatAmountTN(rule.seuilDT)} DT`,
      gravite: scen.gravite,
      branche: scen.branche,
      sousRegleDeclenchee: isAlert ? rule : null,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. SCÉNARIO 02 : Souscription d'un contrat dont la prime est supérieure à (non vie)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[1];
    const isTrigger = !isVieTx && (sourceSys.includes("auto") || sourceSys.includes("irds") || isNonVieIrds || profile.typeOperation === "souscription" || profile.typeOperation === "prime" || !sourceSys);
    const rule = scen.sousRegles.find(r => r.groupe === groupeKey && r.risqueEleve === isRisqueEleve) || scen.sousRegles[2];
    const isAlert = isTrigger && (primeNonVie > rule.seuilDT || primeNonVie > rule.seuilMillimes);
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeur: primeNonVie, valeurFmt: `${primeNonVie.toLocaleString('fr-FR', { useGrouping: 'always', minimumFractionDigits: primeNonVie % 1 !== 0 ? 3 : 0, maximumFractionDigits: 3 })} DT`, rule }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: `Seuil ${rule.seuilDT.toLocaleString('fr-FR', { useGrouping: 'always' })} DT (${rule.label})`,
      valeurs: `${primeNonVie.toLocaleString('fr-FR', { useGrouping: 'always', minimumFractionDigits: primeNonVie % 1 !== 0 ? 3 : 0, maximumFractionDigits: 3 })} DT`,
      seuil: `${rule.seuilDT.toLocaleString('fr-FR', { useGrouping: 'always' })} DT`,
      gravite: scen.gravite,
      branche: scen.branche,
      sousRegleDeclenchee: isAlert ? rule : null,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. SCÉNARIO 03 : Rachat d'un contrat d'assurance vie ou capitalisation
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[2];
    const isTrigger = sourceSys.includes("vie decaissement") || modifType.includes("rachat") || profile.typeOperation === "rachat";
    const rule = scen.sousRegles.find(r => r.groupe === groupeKey && r.risqueEleve === isRisqueEleve) || scen.sousRegles[2];
    const isAlert = isTrigger && (rachatVie > rule.seuilDT || rachatVie > rule.seuilMillimes);
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeur: rachatVie, valeurFmt: `${formatAmountTN(rachatVie)} DT`, rule }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: `Valeur rachat > ${formatAmountTN(rule.seuilDT)} DT (${rule.label})`,
      valeurs: `${formatAmountTN(rachatVie)} DT`,
      seuil: `${formatAmountTN(rule.seuilDT)} DT`,
      gravite: scen.gravite,
      branche: scen.branche,
      sousRegleDeclenchee: isAlert ? rule : null,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. SCÉNARIO 04 : Souscription par client ressortissant d'un pays liste GAFI
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[3];
    const pays = profile.pays || "";
    const isGafi = !!profile.paysGafi ||
      (profile.riskFactors && String(profile.riskFactors).includes("67a3758d951558001cf2e82c")) ||
      PAYS_RISQUE_ELEVE.some(p => pays.toLowerCase().includes(p.toLowerCase()));
    const decisions = isGafi ? generateDecisionsForScenario(scen, { pays, valeurFmt: pays || "Pays GAFI" }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isGafi,
      regle: "Client ressortissant d'un pays sous surveillance renforcée / liste noire du GAFI",
      valeurs: `Pays: ${pays || (isGafi ? "Liste GAFI" : "Conforme")}`,
      seuil: "Pays GAFI = Vrai",
      gravite: scen.gravite,
      branche: scen.branche,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. SCÉNARIO 05 : Augmentation de la valeur des capitaux assurés
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[4];
    const rule = scen.sousRegles.find(r => r.risqueEleve === isRisqueEleve) || scen.sousRegles[0];
    const isTrigger = sourceSys.includes("vie encaissement") || modifType.includes("avenant") || modifType.includes("capital") || profile.typeOperation === "augmentation";
    const isAlert = isTrigger && ratioAugment > rule.multiplicateur;
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeurFmt: `Ratio x${ratioAugment.toFixed(2)}`, rule }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: `Ratio de capital > x${rule.multiplicateur} (${rule.label})`,
      valeurs: `Ratio: x${ratioAugment || 0}`,
      seuil: `> x${rule.multiplicateur}`,
      gravite: scen.gravite,
      branche: scen.branche,
      sousRegleDeclenchee: isAlert ? rule : null,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. SCÉNARIO 06 : Rachat total ou partiel précoce (< 90 jours)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[5];
    let diffDays = null;
    let isEarly = !!profile.rachatMoins90j;

    if (profile.dateSouscription && profile.dateOperation) {
      const d1 = parseDateFRorISO(profile.dateSouscription);
      const d2 = parseDateFRorISO(profile.dateOperation);
      if (d1 && d2) {
        const diff = Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
        if (!isNaN(diff)) {
          diffDays = diff;
          isEarly = diff < 90 && diff >= 0;
        }
      }
    }
    const isTrigger = sourceSys.includes("vie decaissement") || modifType.includes("rachat") || profile.typeOperation === "rachat" || !!profile.rachatMoins90j;
    const isAlert = isTrigger && isEarly;
    const decisions = isAlert ? generateDecisionsForScenario(scen, { delai_jours: diffDays ?? "< 90", valeurFmt: `${diffDays ?? '< 90'} jours` }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: "Rachat total ou partiel demandé moins de 90 jours après la date de souscription",
      valeurs: diffDays !== null ? `${diffDays} jours` : (isEarly ? "< 90 jours" : "Délai normal"),
      seuil: "< 90 jours",
      gravite: scen.gravite,
      branche: scen.branche,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. SCÉNARIO 07 : Changement fréquent du bénéficiaire (vie / capitalisation)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[6];
    const nbModifs = Number(profile.nbChangementsBeneficiaire || profile.count_contract_last_modification_dateeqDatedencaissement_gt3 || 0);
    const isAlert = nbModifs >= 3 || !!profile.changementBeneficiaire;
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeurFmt: `${nbModifs || '≥ 3'} changements` }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: "≥ 3 modifications enregistrées de la clause bénéficiaire (KPI > 3)",
      valeurs: nbModifs > 0 ? `${nbModifs} fois` : (isAlert ? "≥ 3 fois" : "Non"),
      seuil: "≥ 3 modifications",
      gravite: scen.gravite,
      branche: scen.branche,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 8. SCÉNARIO 08 : Capital multirisques habitation incohérent
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[7];
    let rule = scen.sousRegles.find(r => r.groupe === groupeKey) || scen.sousRegles[0];
    const isHabitation = isHabitationBayti || cBr === "B" || !!profile.baytIIcoherent;
    const isAlert = isHabitation && (!!profile.baytIIcoherent || (capNonVie > rule.seuilDT || capNonVie > rule.seuilMillimes));
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeurFmt: `${formatAmountTN(capNonVie)} DT`, rule }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: `Capital multirisques > ${formatAmountTN(rule.seuilDT)} DT selon groupe pro (${rule.label})`,
      valeurs: isAlert ? (capNonVie > 0 ? `${formatAmountTN(capNonVie)} DT` : "Incohérent déclaré") : "Cohérent",
      seuil: `${formatAmountTN(rule.seuilDT)} DT`,
      gravite: scen.gravite,
      branche: scen.branche,
      sousRegleDeclenchee: isAlert ? rule : null,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 9. SCÉNARIO 09 : Souscriptions multiples de contrats vie (court délai ≤ 3 ans)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[8];
    const nbContrats = Number(profile.nbContrats3Ans || 0);
    const isAlert = nbContrats >= 3 || !!profile.souscriptionsMultiples;
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeurFmt: `${nbContrats || '≥ 3'} contrats en < 3 ans` }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: "≥ 3 contrats vie ou capitalisation souscrits dans un délai ≤ 3 ans",
      valeurs: nbContrats > 0 ? `${nbContrats} contrats` : (isAlert ? "≥ 3 contrats" : "0"),
      seuil: "≥ 3 contrats / 3 ans",
      gravite: scen.gravite,
      branche: scen.branche,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 10. SCÉNARIO 10 : Paiement en espèce (> 5 000 DT ou cumul 1 an > 10 000 DT avec primes <= 5 000 DT)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[9];
    const ruleUnitaire = scen.sousRegles[0];
    const ruleCumul = scen.sousRegles[1];
    const isCashChannel = isModeEspeces || (!modePaiement && especes > 0);
    const depasseUnitaire = isCashChannel && (especes > ruleUnitaire.seuilDT || especes > ruleUnitaire.seuilMillimes);
    const cumul1An = Number(profile.cumulEspeces1An || profile.cumulPrimesEspeces1An || profile.sommePrimesEspeces1An || 0);
    const depasseCumul1An = isCashChannel && especes <= ruleCumul.seuilUnitaireMaxDT && (cumul1An > ruleCumul.seuilDT || cumul1An > ruleCumul.seuilMillimes);
    const isFractionnement1An = !depasseUnitaire && depasseCumul1An;
    const isAlert = depasseUnitaire || depasseCumul1An;
    const activeRule = isFractionnement1An ? ruleCumul : ruleUnitaire;
    const decisions = isAlert
      ? generateDecisionsForScenario(scen, {
        valeurFmt: `${formatAmountTN(isFractionnement1An ? cumul1An : especes)} DT`,
        rule: activeRule,
        isFractionnement1An
      }, profile)
      : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      isFractionnement1An,
      cumulEspeces1An: cumul1An,
      regle: isFractionnement1An
        ? "Primes espèces <= 5 000 DT avec somme encaissée sur 1 an > 10 000 DT"
        : "Indicateur interne espèces (> 5 000 DT ou cumul annuel > 10 000 DT) ; vigilance renforcée à partir de 5 000 DT selon l'art. 7 du Règlement CGA n°02/2019",
      valeurs: isFractionnement1An
        ? `${formatAmountTN(cumul1An)} DT / 1 an (prime ${formatAmountTN(especes)} DT)`
        : `${formatAmountTN(especes)} DT ${isModeEspeces ? "(Mode Espèces)" : ""}`,
      seuil: isFractionnement1An ? "> 10 000 DT / 1 an (primes <= 5 000 DT)" : "5 000 DT (ou 10 000 DT / 1 an)",
      gravite: scen.gravite,
      branche: scen.branche,
      sousRegleDeclenchee: isAlert ? activeRule : null,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 11. SCÉNARIO 11 : Somme des capitaux assuré supérieur à (vie)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[10];
    const rule = scen.sousRegles.find(r => r.groupe === groupeKey && r.risqueEleve === isRisqueEleve) || scen.sousRegles[2];
    const isTrigger = isVieTx && (sourceSys.includes("vie") || profile.produitVie || profile.typeOperation === "souscription");
    const isAlert = isTrigger && (capVieFin > rule.seuilDT || capVieFin > rule.seuilMillimes);
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeurFmt: `${formatAmountTN(capVieFin)} DT`, rule }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: `Capital fin de contrat vie > ${formatAmountTN(rule.seuilDT)} DT (${rule.label})`,
      valeurs: `${formatAmountTN(capVieFin)} DT`,
      seuil: `${formatAmountTN(rule.seuilDT)} DT`,
      gravite: scen.gravite,
      branche: scen.branche,
      sousRegleDeclenchee: isAlert ? rule : null,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 12. SCÉNARIO 12 : Souscription d'un contrat dont la prime est supérieure à (vie)
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[11];
    const rule = scen.sousRegles.find(r => r.groupe === groupeKey && r.risqueEleve === isRisqueEleve) || scen.sousRegles[2];
    const isTrigger = isVieTx && (sourceSys.includes("vie") || profile.produitVie || profile.typeOperation === "souscription" || profile.typeOperation === "prime");
    const isAlert = isTrigger && (primesVieTotales > rule.seuilDT || primesVieTotales > rule.seuilMillimes);
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeurFmt: `${formatAmountTN(primesVieTotales)} DT`, rule }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: `Total des primes versées vie > ${formatAmountTN(rule.seuilDT)} DT (${rule.label})`,
      valeurs: `${formatAmountTN(primesVieTotales)} DT`,
      seuil: `${formatAmountTN(rule.seuilDT)} DT`,
      gravite: scen.gravite,
      branche: scen.branche,
      sousRegleDeclenchee: isAlert ? rule : null,
      decisions
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 13. SCÉNARIO 13 : Avance contrat d'assurance vie ou capitalisation
  // ─────────────────────────────────────────────────────────────────────────────
  {
    const scen = AML_SCENARIOS[12];
    const isAvance = modifType.includes("avance") || profile.typeOperation === "avance";
    const montantAvance = Number(profile.montantAvance || profile["montant prestation/décaissement"] || 0);
    const primesCumul = primesVieTotales > 0 ? primesVieTotales : 1;
    const ratioAvance = montantAvance / primesCumul;
    const isAvancePrecoce = !!profile.avanceMoins6Mois;
    const nbAvances12M = Number(profile.nbAvances12Mois || profile.count_contract_avance_gt2_L12M || 0);

    const isAlert = isAvance && (nbAvances12M > 2 || ratioAvance > 0.8 || isAvancePrecoce);
    const decisions = isAlert ? generateDecisionsForScenario(scen, { valeurFmt: `${formatAmountTN(montantAvance)} DT (Ratio: ${(ratioAvance * 100).toFixed(0)}%)` }, profile) : null;

    indicators.push({
      id: scen.id,
      code: scen.code,
      label: scen.description,
      alerte: isAlert,
      regle: "Avance > 80% des primes versées OU avance < 6 mois OU répétée (> 2 en 12 mois)",
      valeurs: isAlert ? `Avance: ${formatAmountTN(montantAvance)} DT (${(ratioAvance * 100).toFixed(0)}% primes)` : "Aucune alerte avance",
      seuil: "> 80% primes OU < 6 mois OU > 2 / an",
      gravite: scen.gravite,
      branche: scen.branche,
      decisions
    });
  }

  const alertes = indicators.filter(i => i.alerte);
  const riskScore = calculateRiskScore(indicators);
  const suspicionAssessment = evaluateStrongSuspicion(profile, {
    alertes,
    indicators,
    groupe: groupeSlug,
    niveauRisque: risqueLabel
  });

  if (suspicionAssessment.doitDeclarer && alertes.length > 0) {
    const ctafText = buildStrongSuspicionCTAFText(profile, alertes, suspicionAssessment);
    for (const ind of indicators) {
      if (ind.alerte && ind.decisions) {
        ind.decisions = {
          ...ind.decisions,
          doitDeclarer: true,
          motifSoupcon: ctafText
        };
      }
    }
  }

  return {
    alert: alertes.length > 0,
    alertes,
    indicators,
    groupe: groupeSlug,
    groupeLabel: PROFESSIONS_GROUPS[mapGroupeKey(groupeSlug)]?.label || groupeSlug,
    niveauRisque: risqueLabel,
    riskScore,
    suspicionAssessment,
    totalScenarios: AML_SCENARIOS.length
  };
}

/**
 * Évalue la convergence de critères LCB-FT selon les 3 niveaux de décision :
 * - Niveau 1 : CLOTURE_SANS_SUITE (faux positif / cohérent)
 * - Niveau 2 : INVESTIGATION_REQUISE (levée de doute ou pièces justificatives)
 * - Niveau 3 : DECLARATION_SOUPCON (soupçon fort caractérisé → DS CTAF recommandée)
 */
export function evaluateStrongSuspicion(profile = {}, alertData = {}) {
  const alertes = alertData.alertes || (alertData.indicators || []).filter(i => i.alerte);
  const codes = new Set(alertes.map(a => a.code || `SCEN_${String(a.id).padStart(2, "0")}`));
  const profInfo = resolveProfessionInfo(profile.statutProfessionnel || profile.activite || profile.LIB_PROF || "", profile.C_PROF || "");
  const profRaw = `${profile.statutProfessionnel || profile.activite || profile.LIB_PROF || ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const isSansRevenu =
    profRaw.includes("sans profession") ||
    profRaw.includes("etudiant") ||
    profRaw.includes("eleve") ||
    profRaw.includes("chomeur") ||
    profRaw.includes("inactif");
  const isRE =
    alertData.niveauRisque === "RE" ||
    profile.niveauRisque === "RE" ||
    profile.riskValue === "Risque Elevé" ||
    !!profile.niveauRisqueElevé;
  const primeVal = Number(profile.prime || 0);
  const scen10Ind = alertes.find(a => (a.code || `SCEN_${String(a.id).padStart(2, "0")}`) === "SCEN_10");
  const cumul1AnVal = Number(profile.cumulEspeces1An || profile.cumulPrimesEspeces1An || profile.sommePrimesEspeces1An || scen10Ind?.cumulEspeces1An || 0);
  const isFractionnementEspeces = !!scen10Ind?.isFractionnement1An || (codes.has("SCEN_10") && cumul1AnVal > 10000 && Number(profile.paiementEspeces ?? primeVal) <= 5000);

  // ── NIVEAU 3 : SOUPÇON FORT (Faisceau d'indices concordants → DS / CTAF) ──
  const motifsDS = [];

  if (
    (codes.has("SCEN_06") || codes.has("SCEN_13")) &&
    (codes.has("SCEN_10") || codes.has("SCEN_12") || codes.has("SCEN_03") || codes.has("SCEN_09") || codes.has("SCEN_05"))
  ) {
    motifsDS.push("Schéma typologique Vie (rachat précoce ou avance élevée combiné à des versements importants ou en espèces)");
  }

  if (codes.has("SCEN_10") && isSansRevenu) {
    motifsDS.push(
      isFractionnementEspeces
        ? "Fractionnement en espèces sur 1 an (> 10 000 DT par primes <= 5 000 DT) pour un profil sans revenu régulier déclaré"
        : "Paiement en espèces > 5 000 DT pour un profil sans revenu régulier déclaré (risque de prête-nom / origine opaque)"
    );
  } else if (isFractionnementEspeces && isRE) {
    motifsDS.push("Fractionnement potentiel en espèces (> 10 000 DT cumulés sur 1 an par primes <= 5 000 DT) pour un client classé Risque Élevé (RE)");
  } else if (
    codes.has("SCEN_10") &&
    isRE &&
    (codes.has("SCEN_01") || codes.has("SCEN_02") || codes.has("SCEN_11") || codes.has("SCEN_12") || codes.has("SCEN_08"))
  ) {
    motifsDS.push("Cumul paiement espèces > 5 000 DT, client à Risque Élevé (RE) et dépassement de seuil capital/prime");
  }

  if (
    codes.has("SCEN_07") &&
    (codes.has("SCEN_10") || codes.has("SCEN_12") || codes.has("SCEN_06") || codes.has("SCEN_03") || codes.has("SCEN_11") || isRE)
  ) {
    motifsDS.push("Changements fréquents de bénéficiaire (≥ 3) associés à des flux financiers élevés, un rachat ou un Risque Élevé");
  }

  if (
    codes.has("SCEN_04") &&
    (codes.has("SCEN_10") || codes.has("SCEN_06") || codes.has("SCEN_07") || codes.has("SCEN_13") || codes.has("SCEN_03") || codes.has("SCEN_11") || codes.has("SCEN_12") || isSansRevenu)
  ) {
    motifsDS.push("Lien avec un pays liste GAFI combiné à une opération financière ou comportementale atypique");
  }

  if (isRE && (codes.has("SCEN_05") || codes.has("SCEN_09")) && alertes.length >= 2) {
    motifsDS.push("Client à Risque Élevé cumulant une augmentation atypique ou des souscriptions multiples Vie avec d'autres alertes");
  }

  if (alertes.length >= 3 && alertes.some(a => a.gravite === "critique")) {
    motifsDS.push("Faisceau concordant d'au moins 3 alertes réglementaires incluant un indicateur de gravité critique");
  }

  if (motifsDS.length > 0) {
    return {
      niveau: 3,
      decision: "DECLARATION_SOUPCON",
      statutRegTools: "Investigation",
      doitDeclarer: true,
      isSystemAlert: true,
      originNote: "Alerte système interne (Simulateur 3 niveaux), et non une alerte générée par RegTools.",
      badgeLabel: "🔴 DS Recommandée",
      motifs: motifsDS
    };
  }

  // ── NIVEAU 2 : INVESTIGATION REQUISE (Demande de justificatifs en agence) ──
  const motifsInv = [];

  if (isFractionnementEspeces) {
    motifsInv.push(
      `Fractionnement potentiel en espèces : primes <= 5 000 DT cumulant ${formatAmountTN(cumul1AnVal || 10000)} DT sur 1 an (> 10 000 DT) ; vérification d'origine des fonds et absence de contournement du seuil requise`
    );
  }
  if (isSansRevenu && (alertes.length > 0 || primeVal > 1000)) {
    motifsInv.push("Profil sans revenu régulier déclaré (étudiant / sans profession) nécessitant un justificatif d'origine des fonds");
  }
  if (codes.has("SCEN_04")) {
    motifsInv.push("Client rattaché à un pays sous surveillance GAFI : vérification de résidence et criblage sanctions requis");
  }
  if (codes.has("SCEN_06") || codes.has("SCEN_07") || codes.has("SCEN_13")) {
    motifsInv.push("Opération comportementale Vie atypique (rachat précoce / clause bénéficiaire / avance) à documenter sur pièces");
  }
  if (isRE && alertes.length >= 1) {
    motifsInv.push("Client classé Risque Élevé (RE) avec alerte réglementaire : revue documentaire renforcée requise");
  }
  if (alertes.length >= 3 || (codes.has("SCEN_10") && alertes.length >= 2)) {
    motifsInv.push("Cumul de plusieurs alertes réglementaires à vérifier auprès de l'agence");
  }

  if (motifsInv.length > 0) {
    return {
      niveau: 2,
      decision: "INVESTIGATION_REQUISE",
      statutRegTools: "Investigation",
      doitDeclarer: false,
      isSystemAlert: true,
      originNote: "Alerte système interne (Simulateur 3 niveaux), et non une alerte générée par RegTools.",
      badgeLabel: "🟠 Investigation requise",
      motifs: motifsInv
    };
  }

  // ── NIVEAU 1 : CLÔTURE SANS SUITE (Faux positif / cohérent) ──
  return {
    niveau: 1,
    decision: "CLOTURE_SANS_SUITE",
    statutRegTools: "Clôturé",
    doitDeclarer: false,
    isSystemAlert: false,
    originNote: null,
    badgeLabel: alertes.length > 0 ? "🟢 Clôture recommandée" : "🟢 Conforme",
    motifs: []
  };
}

/**
 * Rédige l'argumentaire CTAF / goAML complet lorsqu'un soupçon fort (Niveau 3) est caractérisé.
 */
export function buildStrongSuspicionCTAFText(profile = {}, alertes = [], assessment = {}) {
  const productInfo = resolveProductInfo(profile);
  const nom = profile.nom ? `${profile.prenom ? profile.prenom + ' ' : ''}${profile.nom}` : "Sociétaire";
  const profession = profile.activite || profile.LIB_PROF || "Non renseignée";
  const risque = profile.niveauRisque || "RM/RF";
  const police = profile.police || profile.N_POLICE || "En cours";
  const rawAgence = profile.agence || profile.AGENCE || profile.CODE_AGENCE || profile.C_AGENCE || profile["Canal de souscription"] || "";
  const agencyInfo = resolveAgencyInfo(rawAgence);
  const agence = agencyInfo.found
    ? `${agencyInfo.labelAvecDelegation} (code ${agencyInfo.code})`
    : (rawAgence ? agencyInfo.nomComplet : "Agence non renseignée");

  const scenList = alertes.length > 0
    ? alertes.map(a => `- ${a.code || `S${a.id}`} : ${a.label}${a.valeurs ? ` (${a.valeurs})` : ""}`).join("\n")
    : "- Indice LCB-FT ou FPADM (financement de la prolifération des armes de destruction massive) à documenter";

  const motifsList = (assessment.motifs || []).length > 0
    ? assessment.motifs.map(m => `- ${m}`).join("\n")
    : "- Faisceau d'indices concordants sans justification économique probante.";

  return `DÉCLARATION DE SOUPÇON RECOMMANDÉE (Réf. : CTAF — art. 125 de la Loi organique n°2015-26 modifiée par n°2019-09 ; arts. 12-13 du Règlement CGA n°02/2019)
[Origine : Alerte système interne du simulateur 3 niveaux, et non une alerte générée par RegTools]

1. EXPOSÉ FACTUEL :
Sociétaire : ${nom} (Profession déclarée : ${profession}, Profil de risque : ${risque}).
Contrat : ${productInfo.libelleComplet || productInfo.nomProduit}, Police n°${police}${profile.quittance || profile.N_QUITTANCE ? `, Quittance n°${profile.quittance || profile.N_QUITTANCE}` : ""} (${agence}).

2. SCÉNARIOS RÉGLEMENTAIRES DÉCLENCHÉS :
${scenList}

3. CRITÈRES DE SOUPÇON FORT & RED FLAGS :
${motifsList}

4. QUALIFICATION JURIDIQUE & RECOMMANDATION :
La convergence de ces éléments appelle une décision documentée au regard de l'article 125 de la Loi organique n°2015-26, modifiée par la loi organique n°2019-09, et des articles 12-13 du Règlement CGA n°02/2019, dont le périmètre inclut depuis l'avenant du 27 juin 2025 le financement de la prolifération des armes de destruction massive. Si le soupçon est retenu, une Déclaration de Soupçon doit être transmise à la CTAF selon la procédure applicable.`;
}
