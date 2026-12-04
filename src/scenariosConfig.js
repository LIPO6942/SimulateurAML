// ─── CONFIGURATION OFFICIELLE DES 13 SCÉNARIOS AML (REGTOOLS / LCB-FT) ───────
// Ce fichier centralise et mémorise l'ensemble des 13 scénarios réglementaires.
// Il peut être modifié directement ou rechargé dynamiquement pour ajuster les seuils,
// règles, critères de détection et textes types de clôture / investigation / soupçon.

function pickPhrase(variants, data, tag) {
  const clean = variants.filter(Boolean);
  const key = `${data.police || ""}|${data.nom || ""}|${data.valeurFmt || ""}|${data.primeFmt || ""}|${tag}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return clean[((hash >>> 0) + Number(data.variantSeed || 0)) % clean.length];
}

export const PROFESSIONS_GROUPS = {
  groupe1: {
    id: "g1",
    label: "Élève / Étudiant / Sans Profession / Travailleur indépendant",
    roles: ["Elève", "Etudiant", "élève", "étudiant", "Sans Profession", "sans profession", "Travailleur indépendants", "Travailleur indépendant", "travailleur indépendant", "travailleur independant"]
  },
  groupe2: {
    id: "g2",
    label: "Salarié / Fonctionnaire",
    roles: ["Salarié", "salarié", "salarie", "Fonctionnaire", "fonctionnaire"]
  },
  groupe3: {
    id: "g3",
    label: "Retraité",
    roles: ["Retraité", "retraité", "retraite"]
  },
  groupe4: {
    id: "g4",
    label: "Chef d'Entreprise / Profession Libérale",
    roles: ["Chef d'Entreprise", "Chef d'entreprise", "chef d'entreprise", "chef dentreprise", "Profession Libérale", "Profession libérale", "profession libérale", "profession liberale", "PM", "pm", "Médecin", "Medecin", "Docteur", "Avocat", "Pharmacien", "Architecte", "Notaire", "Expert"]
  }
};

export const PAYS_RISQUE_ELEVE = [
  "Myanmar", "Cameroun", "République démocratique du Congo", "Croatie", "Haïti", "Iran",
  "Kenya", "Corée du Nord", "Monaco", "Namibie", "Viêt Nam", "Sud-Soudan", "Syrie",
  "Venezuela", "Yémen", "Liban", "Laos", "Algérie", "Bolivie", "Angola", "Népal",
  "Côte d'Ivoire", "Afghanistan", "Iles Vierges américaines", "Soudan", "Israël",
  "Russie", "Pakistan", "Niger", "Nigeria", "Mozambique", "Mali", "Koweït",
  "Papouasie-Nouvelle-Guinée"
];

/**
 * 13 Scénarios réglementaires officiels
 */
export const AML_SCENARIOS = [
  {
    id: 1,
    code: "SCEN_01",
    description: "Somme des capitaux assuré supérieur à (non vie)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    gravite: "haute",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "equals", value: "Auto/Irds" }
      ]
    },
    champCible: "max_cap",
    unite: "TND",
    sousRegles: [
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 50000000, seuilDT: 50000, label: "G1 (Élève/Étudiant/Sans prof/Indép) - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 30000000, seuilDT: 30000, label: "G1 (Élève/Étudiant/Sans prof/Indép) - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 150000000, seuilDT: 150000, label: "G2 (Salarié/Fonctionnaire) - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 80000000, seuilDT: 80000, label: "G2 (Salarié/Fonctionnaire) - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 200000000, seuilDT: 200000, label: "G3 (Retraité) - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 160000000, seuilDT: 160000, label: "G3 (Retraité) - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 500000000, seuilDT: 500000, label: "G4 (Chef d'ent./Prof. lib.) - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 200000000, seuilDT: 200000, label: "G4 (Chef d'ent./Prof. lib.) - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => {
      const p = data.primeFmt;
      if (data.estCumulMultiContrats) {
        return pickPhrase([
          `Cumul de capitaux (${data.valeurFmt}) réparti sur les contrats actifs du client (${data.profNaturelle})${p ? `, prime payée de ${p}` : ""}, cohérence vérifiée.`,
          `Somme des capitaux (${data.valeurFmt}) justifiée par le portefeuille multi-contrats du sociétaire (${data.profNaturelle})${p ? `, quittance réglée de ${p}` : ""}.`,
          `Ensemble des garanties Non-Vie (${data.valeurFmt})${p ? ` pour une prime encaissée de ${p}` : ""}, en adéquation avec la situation du client (${data.profNaturelle}).`
        ], data, "SCEN_01_CUMUL");
      }
      if (data.codeBranche === "B") {
        const hasModestPrime = data.primeDinars > 0 && data.primeDinars <= 400 && p;
        const hasSeniority = data.anciennete && data.anciennete.ageYears >= 2;
        return pickPhrase([
          hasSeniority && p
            ? `Police habitation ouverte depuis ${data.anciennete.year}${hasModestPrime ? " à prime annuelle modique" : " avec une prime payée"} de ${p}, garanties du pack (${data.valeurFmt}) cohérentes avec le profil (${data.profNaturelle}).`
            : null,
          p
            ? `Couverture habitation Beyti (${data.valeurFmt} de garanties forfaitaires pour une prime payée de ${p}), profil client (${data.profNaturelle}) cohérent.`
            : null,
          data.valeurBienFmt && data.valeurBienDinars > 0
            ? `Garanties forfaitaires (${data.valeurFmt}, bien déclaré ${data.valeurBienFmt})${p ? ` et prime réglée de ${p}` : ""}, activité de ${data.profNaturelle} vérifiée.`
            : null,
          `Capitaux cumulés du pack habitation (${data.valeurFmt})${p ? ` pour une prime payée de ${p}` : ""}, cohérents avec le foyer et la profession (${data.profNaturelle}).`,
          `Montant garanti (${data.valeurFmt}) propre au barème de la formule habitation${p ? ` (prime réglée : ${p})` : ""}, client (${data.profNaturelle}) sans anomalie.`
        ], data, "SCEN_01_HAB");
      }
      const hasSeniority = data.anciennete && data.anciennete.ageYears >= 2;
      return pickPhrase([
        hasSeniority
          ? `Contrat suivi depuis ${data.anciennete.year}, capitaux assurés (${data.valeurFmt})${p ? ` et prime payée de ${p}` : ""} cohérents avec le bien garanti (${data.profNaturelle}).`
          : null,
        `Capitaux assurés (${data.valeurFmt})${p ? ` pour une prime réglée de ${p}` : ""} en adéquation avec la valeur du bien garanti et le profil (${data.profNaturelle}).`,
        `Couverture de ${data.valeurFmt}${p ? ` (prime encaissée de ${p})` : ""} justifiée par le risque déclaré sur ce ${data.produitCourt} et la situation du client (${data.profNaturelle}).`
      ], data, "SCEN_01_GEN");
    },
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Examen sur le contrat ${data.libelleProduit || data.produit} (Police n°${data.police}${data.quittance ? `, Quittance n°${data.quittance}` : ''}, ${data.agence}).\n2. DÉCLENCHEUR : Somme des capitaux assurés Non-Vie (${data.valeurFmt}${data.capitalContratFmt && data.estCumulMultiContrats ? `, dont ${data.capitalContratFmt} sur cette police` : ''}) ${data.depasseSeuil === false ? 'contrôlée au regard du' : 'excédant le'} seuil de ${rule.seuilDT.toLocaleString('fr-TN')} DT pour la catégorie ${rule.label}.\n3. ANALYSE KYC : Sociétaire ${data.nom} (${data.profession}), risque ${data.risque}.\n4. POINTS DE CONTRÔLE : Contrôle de la réalité du bien assuré et adéquation des garanties au titre du produit ${data.produit}. Aucune anomalie LCB-FT.`
  },
  {
    id: 2,
    code: "SCEN_02",
    description: "Souscription d'un contrat dont la prime est supérieure à (non vie)",
    branche: "Non-Vie",
    source_system: "Auto/Irds",
    gravite: "haute",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "equals", value: "Auto/Irds" }
      ]
    },
    champCible: "PRIME_ENCAIS",
    unite: "TND",
    sousRegles: [
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 1000000, seuilDT: 1000, label: "G1 - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 400000, seuilDT: 400, label: "G1 - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 2500000, seuilDT: 2500, label: "G2 - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 1000000, seuilDT: 1000, label: "G2 - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 3000000, seuilDT: 3000, label: "G3 - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 2000000, seuilDT: 2000, label: "G3 - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 6000000, seuilDT: 6000, label: "G4 - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 3000000, seuilDT: 3000, label: "G4 - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Prime (${data.valeurFmt}) en adéquation avec le tarif du ${data.produitCourt} et les revenus du client (${data.profNaturelle}).`,
      `Cotisation (${data.valeurFmt}) cohérente avec le risque couvert et l'activité (${data.profNaturelle}), alerte écartée.`,
      `Montant de prime justifié par l'étendue des garanties du ${data.produitCourt}, situation du client (${data.profNaturelle}) vérifiée.`
    ], data, "SCEN_02"),
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Quittance émise sur le contrat ${data.libelleProduit || data.produit} (Police n°${data.police}${data.quittance ? `, Quittance n°${data.quittance}` : ''}, ${data.agence}).\n2. DÉCLENCHEUR : Prime Non-Vie de ${data.valeurFmt} ${data.depasseSeuil === false ? 'analysée au regard du' : 'excédant le'} seuil de ${rule.seuilDT.toLocaleString('fr-TN')} DT.\n3. ANALYSE KYC : Cohérence des revenus déclarés (${data.profession}) avec le paiement de la prime pour le produit ${data.produit}. Mode d'encaissement régulier.`
  },
  {
    id: 3,
    code: "SCEN_03",
    description: "Rachat d'un contrat d'assurance vie ou capitalisation",
    branche: "Vie",
    source_system: "vie decaissement",
    gravite: "haute",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "contains", value: "vie decaissement" },
        { key: "modification_type", op: "contains", value: "rachat" }
      ]
    },
    champCible: "capital",
    unite: "TND",
    sousRegles: [
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 20000000, seuilDT: 20000, label: "G1 - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 10000000, seuilDT: 10000, label: "G1 - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 30000000, seuilDT: 30000, label: "G2 - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 15000000, seuilDT: 150000, label: "G2 - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 50000000, seuilDT: 50000, label: "G3 - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 30000000, seuilDT: 30000, label: "G3 - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 100000000, seuilDT: 100000, label: "G4 - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 50000000, seuilDT: 50000, label: "G4 - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Rachat de ${data.valeurFmt} justifié par l'ancienneté du ${data.produitCourt}, fonds virés sur le compte du souscripteur.`,
      `Opération de rachat (${data.valeurFmt}) cohérente avec l'épargne constituée, règlement vers le titulaire du contrat.`
    ], data, "SCEN_03"),
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Rachat sur contrat d'assurance vie ${data.libelleProduit || data.produit} (Police n°${data.police}, ${data.agence}).\n2. DÉCLENCHEUR : Rachat de ${data.valeurFmt} supérieur au seuil de ${rule.seuilDT.toLocaleString('fr-TN')} DT.\n3. ANALYSE KYC : Ancienneté du contrat, motif du rachat, RIB bénéficiaire vérifié et traçabilité des primes de ${data.produit}.`
  },
  {
    id: 4,
    code: "SCEN_04",
    description: "Souscription d'un contrat par un client ressortissant d'un pays sur la liste du GAFI",
    branche: "Tous",
    source_system: "Tous",
    gravite: "critique",
    declencheur: {
      operateur: "OR",
      conditions: [
        { key: "riskFactors", op: "equals", value: "Risque Elevé", riskfactorId: "67a3758d951558001cf2e82c" },
        { key: "pays", op: "in", value: PAYS_RISQUE_ELEVE }
      ]
    },
    champCible: "pays",
    unite: "Pays",
    sousRegles: [
      { id: 1, label: "Ressortissant ou résident d'un pays sous surveillance renforcée / liste noire du GAFI", seuilDT: 0 }
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Client résidant et actif en Tunisie (${data.profNaturelle}), criblage sanctions négatif sur le dossier.`,
      `Résidence fiscale et activité établies en Tunisie, aucune correspondance sanctions / PPE relevée.`
    ], data, "SCEN_04"),
    noteInvestigationTemplate: (data) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Souscription du produit ${data.libelleProduit || data.produit} (Police n°${data.police}, ${data.agence}).\n2. DÉCLENCHEUR : Alerte GAFI / Pays à haut risque (${data.pays}).\n3. DILIGENCES RENFORCÉES : Application article 20 règlement CGA n°2019-02. Ayant droit économique vérifié, absence de statut PEP/PPE, criblage listes sanctions gel des avoirs négatif pour le contrat ${data.produit}.`
  },
  {
    id: 5,
    code: "SCEN_05",
    description: "Augmentation de la valeur des capitaux assurés",
    branche: "Vie",
    source_system: "vie encaissement",
    gravite: "haute",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "modification_type", op: "contains", value: "Avenant de modification de capitaux" },
        { key: "source_system", op: "equals", value: "vie encaissement" }
      ]
    },
    champCible: "capital",
    unite: "Ratio",
    sousRegles: [
      { id: 1, risqueEleve: false, multiplicateur: 2, label: "Ratio capital > 2x Capital précédent (Risque Normal/Modéré)" },
      { id: 2, risqueEleve: true, multiplicateur: 1.25, label: "Ratio capital > 1.25x Capital précédent (Risque Élevé)" }
    ],
    motifClotureTemplate: (data) => {
      const p = data.primeFmt;
      return pickPhrase([
        `Relèvement du capital (${data.valeurFmt})${p ? ` et prime versée de ${p}` : ""} justifiés par l'épargne constituée (${data.profNaturelle}).`,
        `Hausse de capital (${data.valeurFmt})${p ? ` pour un versement de ${p}` : ""} cohérente avec l'évolution patrimoniale de ${data.nom} (${data.profNaturelle}).`
      ], data, "SCEN_05");
    },
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Avenant de capitaux sur le contrat ${data.libelleProduit || data.produit} (Police n°${data.police}).\n2. DÉCLENCHEUR : Augmentation substantielle de capitaux (ratio > x${rule.multiplicateur}).\n3. CONTRÔLE : Provenance des nouveaux capitaux injectés sur le produit ${data.produit} et absence d'anomalie LCB-FT.`
  },
  {
    id: 6,
    code: "SCEN_06",
    description: "Rachat total ou partiel d'un contrat d'assurance vie ou capitalisation (précoce < 90 jours)",
    branche: "Vie",
    source_system: "vie decaissement",
    gravite: "critique",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "modification_type", op: "contains", value: "RACHAT TOTAL" },
        { key: "source_system", op: "equals", value: "vie decaissement" }
      ]
    },
    champCible: "delai_jours",
    unite: "Jours",
    sousRegles: [
      { id: 1, seuilJours: 90, label: "Délai entre date de souscription et date de rachat < 90 jours" }
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Rachat anticipé (${data.delai_jours || '< 90'} j) motivé par un besoin ponctuel documenté, reversé sur le compte d'origine.`,
      `Désengagement rapide (${data.delai_jours || '< 90'} j) justifié sur pièces, remboursement tracé vers l'émetteur initial.`
    ], data, "SCEN_06"),
    noteInvestigationTemplate: (data) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Rachat précoce sur contrat ${data.libelleProduit || data.produit} (Police n°${data.police}).\n2. DÉCLENCHEUR : Rachat total intervenu ${data.delai_jours || '< 90'} jours après souscription.\n3. INVESTIGATION : Justificatifs du motif de désengagement rapide sur le produit ${data.produit} et traçabilité des versements initiaux.`
  },
  {
    id: 7,
    code: "SCEN_07",
    description: "Le changement fréquent du bénéficiaire pour les contrats vie et capitalisation",
    branche: "Vie",
    source_system: "vie encaissement",
    gravite: "moyenne",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "contains", value: "vie encaissement" },
        { key: "modification_type", op: "isAnyOf", value: ["CHANGEMENT DE BENEFICIAIRE", "CHANGEMENT DU BENEFICIAIRE"] }
      ]
    },
    champCible: "kpi_nb_changements",
    unite: "Modifications",
    sousRegles: [
      { id: 1, kpiName: "count_contract_last_modification_dateeqDatedencaissement_gt3", seuilCount: 3, label: "Plus de 3 modifications de bénéficiaire (KPI > 3)" }
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Modifications de bénéficiaire justifiées par la situation familiale (pièces d'état civil vérifiées).`,
      `Désignations successives expliquées par un changement familial documenté au dossier.`
    ], data, "SCEN_07"),
    noteInvestigationTemplate: (data) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Clause bénéficiaire du contrat ${data.libelleProduit || data.produit} (Police n°${data.police}).\n2. DÉCLENCHEUR : Changements successifs de bénéficiaire (> 3).\n3. CONTRÔLE : Examen des actes d'état civil justifiant chaque désignation au titre du produit ${data.produit}.`
  },
  {
    id: 8,
    code: "SCEN_08",
    description: "Le capital assuré du contrat multirisques habitation est incohérent avec le profil client",
    branche: "Non-Vie",
    source_system: "auto",
    gravite: "haute",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "contains", value: "auto" }
      ]
    },
    champCible: "max_cap",
    unite: "TND",
    sousRegles: [
      { id: 1, groupe: "groupe1", seuilMillimes: 400000000, seuilDT: 400000, label: "G1 (Élève/Étudiant/Sans prof/Indép) : Capital > 400 000 DT" },
      { id: 2, groupe: "groupe2", seuilMillimes: 800000000, seuilDT: 800000, label: "G2 (Salarié/Fonctionnaire) : Capital > 800 000 DT" },
      { id: 3, groupe: "groupe4", seuilMillimes: 1000000000, seuilDT: 1000000, label: "G4 (Chef d'entreprise / Prof libérale) : Capital > 1 000 000 DT" }
    ],
    motifClotureTemplate: (data) => {
      const p = data.primeFmt;
      return pickPhrase([
        `Valeur assurée (${data.valeurFmt})${p ? ` et prime payée de ${p}` : ""} en rapport avec le bien immobilier garanti et les revenus du client (${data.profNaturelle}).`,
        `Capital habitation (${data.valeurFmt})${p ? ` pour une cotisation de ${p}` : ""} cohérent avec l'expertise du logement et le profil (${data.profNaturelle}).`,
        `Garanties souscrites (${data.valeurFmt}${p ? `, prime réglée de ${p}` : ""}) justifiées par la consistance du bien assuré, client (${data.profNaturelle}) vérifié.`
      ], data, "SCEN_08");
    },
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Contrat multirisque habitation ${data.libelleProduit || data.produit} (Police n°${data.police}${data.quittance ? `, Quittance n°${data.quittance}` : ''}, ${data.agence}).\n2. DÉCLENCHEUR : Capital garanti (${data.valeurFmt}) ${data.depasseSeuil === false ? 'examiné au regard du' : 'supérieur au'} seuil de ${rule.seuilDT.toLocaleString('fr-TN')} DT.\n3. CONTRÔLE : Titre de propriété et cohérence de l'expertise pour le logement couvert par le produit ${data.produit}.`
  },
  {
    id: 9,
    code: "SCEN_09",
    description: "Souscription multiples de contrats vie ou capitalisation en vigueur pour un court délai",
    branche: "Vie",
    source_system: "vie encaissement",
    gravite: "moyenne",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "equals", value: "vie encaissement" }
      ]
    },
    champCible: "nb_contrats_3ans",
    unite: "Contrats",
    sousRegles: [
      { id: 1, seuilDureeAnnees: 3, seuilContrats: 3, label: "Souscription de multiples contrats de vie (≥ 3 contrats) dans un délai ≤ 3 ans" }
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Polices multiples ouvertes pour des projets familiaux distincts, effort d'épargne cohérent avec l'activité (${data.profNaturelle}).`,
      `Cumul des souscriptions adapté aux objectifs patrimoniaux et aux revenus déclarés du client (${data.profNaturelle}).`
    ], data, "SCEN_09"),
    noteInvestigationTemplate: (data) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Polices multiples souscrites en ${data.libelleProduit || data.produit} (≥ 3 contrats sur 3 ans).\n2. DÉCLENCHEUR : Multiplication des souscriptions vie sur court délai.\n3. CONTRÔLE : Cumul des primes et adéquation avec les capacités d'épargne réelles du sociétaire pour ${data.produit}.`
  },
  {
    id: 10,
    code: "SCEN_10",
    description: "Paiement en espèce",
    branche: "Tous",
    source_system: "auto/irds, vie encaissement",
    gravite: "critique",
    declencheur: {
      operateur: "OR",
      conditions: [
        { key: "source_system", op: "contains", value: "auto/irds" },
        { key: "source_system", op: "equals", value: "vie encaissement" }
      ]
    },
    champCible: "amount",
    unite: "TND",
    sousRegles: [
      {
        id: 1,
        seuilMillimes: 5000000,
        seuilDT: 5000,
        modesEspeces: ["ESPECE", "ESPEC", "1", 1],
        label: "Montant > 5 000 DT (5 000 000 millimes) ET (MODE_PAIEMENT = ESPECE OU M = 1)"
      }
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Encaissement en espèces (${data.valeurFmt}) compatible avec la profession (${data.profNaturelle}) et la prime due, aucun fractionnement.`,
      `Règlement comptant de ${data.valeurFmt} justifié par la nature de l'activité (${data.profNaturelle}) sur ce ${data.produitCourt}.`,
      `Versement espèces (${data.valeurFmt}) cohérent avec les flux usuels du client (${data.profNaturelle}), opération ponctuelle.`
    ], data, "SCEN_10"),
    noteInvestigationTemplate: (data) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Encaissement au comptant sur contrat ${data.libelleProduit || data.produit} (Police n°${data.police}, ${data.agence}).\n2. DÉCLENCHEUR : Paiement en liquidités de ${data.valeurFmt} (seuil légal 5 000 DT - Loi 2015-26).\n3. CONTRÔLE : Justification des espèces, cohérence avec la profession ${data.profession} et proportionnalité de la prime pour le produit ${data.produit}.`
  },
  {
    id: 11,
    code: "SCEN_11",
    description: "Somme des capitaux assuré supérieur à (vie)",
    branche: "Vie",
    source_system: "vie",
    gravite: "haute",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "contains", value: "vie" }
      ]
    },
    champCible: "Capital_fin_contrat",
    unite: "TND",
    sousRegles: [
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 50000000, seuilDT: 50000, label: "G1 (Élève/Étudiant/Sans prof/Indép) - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 30000000, seuilDT: 30000, label: "G1 (Élève/Étudiant/Sans prof/Indép) - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 150000000, seuilDT: 150000, label: "G2 (Salarié/Fonctionnaire) - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 80000000, seuilDT: 80000, label: "G2 (Salarié/Fonctionnaire) - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 200000000, seuilDT: 200000, label: "G3 (Retraité) - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 160000000, seuilDT: 160000, label: "G3 (Retraité) - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 500000000, seuilDT: 500000, label: "G4 (Chef d'ent./Prof. lib.) - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 200000000, seuilDT: 200000, label: "G4 (Chef d'ent./Prof. lib.) - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => {
      const p = data.primeFmt;
      return pickPhrase([
        `Capital prévu au terme (${data.valeurFmt})${p ? ` avec une prime payée de ${p}` : ""} proportionné aux revenus du client (${data.profNaturelle}) et à la durée du contrat.`,
        `Montant garanti (${data.valeurFmt})${p ? ` pour une cotisation de ${p}` : ""} cohérent avec l'effort d'épargne et l'activité (${data.profNaturelle}).`
      ], data, "SCEN_11");
    },
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Capitalisation / Épargne ${data.libelleProduit || data.produit} (Police n°${data.police}).\n2. DÉCLENCHEUR : Capital en fin de contrat de ${data.valeurFmt} supérieur au seuil de ${rule.seuilDT.toLocaleString('fr-TN')} DT.\n3. ANALYSE : Solvabilité de l'adhérent et conformité de la clause bénéficiaire sur le contrat ${data.produit}.`
  },
  {
    id: 12,
    code: "SCEN_12",
    description: "Souscription d'un contrat dont la prime est supérieure à (vie)",
    branche: "Vie",
    source_system: "vie",
    gravite: "haute",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "contains", value: "vie" }
      ]
    },
    champCible: "montant total des primes versees",
    unite: "TND",
    sousRegles: [
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 1000000, seuilDT: 1000, label: "G1 - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 400000, seuilDT: 400, label: "G1 - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 2500000, seuilDT: 2500, label: "G2 - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 1000000, seuilDT: 1000, label: "G2 - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 3000000, seuilDT: 3000, label: "G3 - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 2000000, seuilDT: 2000, label: "G3 - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 6000000, seuilDT: 6000, label: "G4 - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 3000000, seuilDT: 3000, label: "G4 - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Primes versées (${data.valeurFmt}) en ligne avec les capacités d'épargne et l'activité de ${data.profNaturelle}.`,
      `Cumul des versements (${data.valeurFmt}) cohérent avec les revenus déclarés du souscripteur (${data.profNaturelle}).`
    ], data, "SCEN_12"),
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Primes versées sur contrat ${data.libelleProduit || data.produit} (Police n°${data.police}).\n2. DÉCLENCHEUR : Primes cumulées de ${data.valeurFmt} excédant le seuil de ${rule.seuilDT.toLocaleString('fr-TN')} DT.\n3. CONTRÔLE : Adéquation des versements avec les justificatifs de revenus pour le produit ${data.produit}.`
  },
  {
    id: 13,
    code: "SCEN_13",
    description: "Avance contrat d'assurance vie ou capitalisation",
    branche: "Vie",
    source_system: "vie decaissement",
    gravite: "haute",
    declencheur: {
      operateur: "AND",
      conditions: [
        { key: "source_system", op: "equals", value: "vie decaissement" },
        { key: "modification_type", op: "contains", value: "avance" }
      ]
    },
    champCible: "montant prestation/décaissement",
    unite: "TND / Conditions",
    sousRegles: [
      {
        id: 1,
        operateur: "OR",
        conditions: [
          { type: "kpi", name: "count_contract_avance_gt2_L12M", label: "Plus de 2 avances sur les 12 derniers mois (KPI > 2)" },
          { type: "ratio", ratio: 0.8, base: "Montant total des primes versees", label: "Montant de l'avance > 80% des primes versées" },
          { type: "date", seuilMois: 6, label: "Avance demandée moins de 6 mois après la souscription" }
        ],
        label: "Avances répétées (> 2 sur 12 mois) OU montant > 80% des primes OU avance précoce < 6 mois"
      }
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Avance (${data.valeurFmt}) conforme aux conditions contractuelles et motivée par un besoin de trésorerie ponctuel.`,
      `Demande d'avance (${data.valeurFmt}) justifiée sur un contrat régulier, client connu sans antécédent.`
    ], data, "SCEN_13"),
    noteInvestigationTemplate: (data) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Demande d'avance sur contrat ${data.libelleProduit || data.produit} (Police n°${data.police}).\n2. DÉCLENCHEUR : Avance de ${data.valeurFmt} sur contrat vie.\n3. CONTRÔLE : Respect des critères d'avance sur ${data.produit} et régularité des flux antérieurs.`
  }
];

export default AML_SCENARIOS;
