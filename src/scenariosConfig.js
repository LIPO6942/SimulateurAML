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
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 70000000, seuilDT: 70000, label: "G1 (Élève/Étudiant/Sans prof/Indép) - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 50000000, seuilDT: 50000, label: "G1 (Élève/Étudiant/Sans prof/Indép) - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 150000000, seuilDT: 150000, label: "G2 (Salarié/Fonctionnaire) - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 100000000, seuilDT: 100000, label: "G2 (Salarié/Fonctionnaire) - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 200000000, seuilDT: 200000, label: "G3 (Retraité) - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 160000000, seuilDT: 160000, label: "G3 (Retraité) - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 500000000, seuilDT: 500000, label: "G4 (Chef d'ent./Prof. lib.) - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 250000000, seuilDT: 250000, label: "G4 (Chef d'ent./Prof. lib.) - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => {
      const p = data.primeFmt;
      if (data.estCumulMultiContrats) {
        return pickPhrase([
          `Clôture pour dossier cohérent : cumul de capitaux (${data.valeurFmt}) réparti sur les contrats actifs du client (${data.profNaturelle})${p ? `, prime payée de ${p}` : ""}; rien à signaler.`,
          `Somme des capitaux (${data.valeurFmt}) justifiée par le portefeuille multi-contrats (${data.profNaturelle})${p ? `, quittance réglée de ${p}` : ""}; rien à déclarer.`,
          `Clôture sans suite : garanties Non-Vie (${data.valeurFmt})${p ? ` pour une prime encaissée de ${p}` : ""}, en adéquation avec le profil (${data.profNaturelle}); RAS.`
        ], data, "SCEN_01_CUMUL");
      }
      if (data.codeBranche === "B") {
        const hasModestPrime = data.primeDinars > 0 && data.primeDinars <= 400 && p;
        const hasSeniority = data.anciennete && data.anciennete.ageYears >= 2;
        return pickPhrase([
          hasSeniority && p
            ? `Clôture pour dossier cohérent : police habitation ouverte depuis ${data.anciennete.year}${hasModestPrime ? " à prime annuelle modique" : " avec une prime payée"} de ${p}, garanties (${data.valeurFmt}) en phase avec le profil (${data.profNaturelle}); rien à signaler.`
            : null,
          p
            ? `Couverture habitation Beyti (${data.valeurFmt} de garanties forfaitaires pour une prime payée de ${p}), profil (${data.profNaturelle}) cohérent; rien à déclarer.`
            : null,
          p
            ? `Clôture pour opération conforme : garanties forfaitaires habitation (${data.valeurFmt}) pour une prime réglée de ${p}, profil (${data.profNaturelle}); rien à signaler.`
            : null,
          `Capitaux cumulés du pack habitation (${data.valeurFmt})${p ? ` pour une prime payée de ${p}` : ""}, en adéquation avec le profil du souscripteur (${data.profNaturelle}); RAS.`,
          `Clôture sans suite : montant garanti (${data.valeurFmt}) propre au barème habitation${p ? ` (prime réglée : ${p})` : ""}, client (${data.profNaturelle}); rien à déclarer.`
        ], data, "SCEN_01_HAB");
      }
      const hasSeniority = data.anciennete && data.anciennete.ageYears >= 2;
      return pickPhrase([
        hasSeniority
          ? `Clôture pour contrat suivi depuis ${data.anciennete.year} : capitaux assurés (${data.valeurFmt})${p ? ` et prime payée de ${p}` : ""} cohérents avec le bien garanti (${data.profNaturelle}); rien à signaler.`
          : null,
        `Capitaux assurés (${data.valeurFmt})${p ? ` pour une prime réglée de ${p}` : ""} en adéquation avec la valeur du bien garanti et le profil (${data.profNaturelle}); rien à déclarer.`,
        `Clôture pour opération conforme : couverture de ${data.valeurFmt}${p ? ` (prime encaissée de ${p})` : ""} justifiée par la situation du client (${data.profNaturelle}); RAS.`,
        `Clôture pour dossier cohérent : garanties de ${data.valeurFmt}${p ? ` (prime payée : ${p})` : ""} adaptées au risque et au profil (${data.profNaturelle}); rien à signaler.`
      ], data, "SCEN_01_GEN");
    },
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Examen sur le contrat ${data.libelleProduit || data.produit} (Police n°${data.police}${data.quittance ? `, Quittance n°${data.quittance}` : ''}, ${data.agence}).\n2. DÉCLENCHEUR : Somme des capitaux assurés Non-Vie (${data.valeurFmt}${data.capitalContratFmt && data.estCumulMultiContrats ? `, dont ${data.capitalContratFmt} sur cette police` : ''}) ${data.depasseSeuil === false ? 'contrôlée au regard du' : 'excédant le'} seuil de ${rule.seuilDT.toLocaleString('fr-FR', { useGrouping: 'always' })} DT pour la catégorie ${rule.label}.\n3. ANALYSE KYC : Sociétaire ${data.nom} (${data.professionKyc || data.profession}), risque ${data.risque}.\n4. POINTS DE CONTRÔLE : Contrôle de la réalité du bien assuré et adéquation des garanties au titre du produit ${data.produit}. Aucune anomalie LCB-FT.`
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
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 1300000, seuilDT: 1300, label: "G1 - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 800000, seuilDT: 800, label: "G1 - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 3000000, seuilDT: 3000, label: "G2 - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 1500000, seuilDT: 1500, label: "G2 - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 3500000, seuilDT: 3500, label: "G3 - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 2500000, seuilDT: 2500, label: "G3 - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 7000000, seuilDT: 7000, label: "G4 - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 3500000, seuilDT: 3500, label: "G4 - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => {
      const hasBien = !data.isHabitation && data.valeurBienFmt && data.valeurBienDinars > 0;
      const hasSeniority = data.anciennete && data.anciennete.ageYears >= 2;
      if (data.codeBranche === "A") {
        return pickPhrase([
          hasBien
            ? `Clôture pour prime Auto cohérente (${data.valeurFmt}) au regard de la valeur assurée du véhicule (${data.valeurBienFmt}) et du profil (${data.profNaturelle}); rien à signaler.`
            : `Clôture pour prime Auto régulière (${data.valeurFmt}) compatible avec la formule souscrite et le profil (${data.profNaturelle}); rien à signaler.`,
          hasBien
            ? `Cotisation Auto (${data.valeurFmt}) en rapport avec le capital du véhicule (${data.valeurBienFmt}) et la situation du client (${data.profNaturelle}); rien à déclarer.`
            : `Cotisation de ${data.valeurFmt} sur ce ${data.produitCourt} en phase avec le tarif et l'activité du client (${data.profNaturelle}); rien à déclarer.`,
          hasSeniority && hasBien
            ? `Clôture sans suite : prime (${data.valeurFmt}) sur contrat auto suivi depuis ${data.anciennete.year} cohérente avec le véhicule (${data.valeurBienFmt}) et le profil (${data.profNaturelle}); RAS.`
            : hasBien
              ? `Clôture sans suite : tarif Auto (${data.valeurFmt}) adapté à la valeur du véhicule (${data.valeurBienFmt}) et au profil (${data.profNaturelle}); RAS.`
              : `Clôture sans suite : prime (${data.valeurFmt}) conforme au contrat auto souscrit par ce client (${data.profNaturelle}); RAS.`
        ], data, "SCEN_02_AUTO");
      }
      return pickPhrase([
        hasBien
          ? `Clôture pour opération régulière : prime (${data.valeurFmt}) cohérente avec le bien garanti (${data.valeurBienFmt}) et le profil (${data.profNaturelle}); rien à signaler.`
          : `Clôture pour opération régulière : prime (${data.valeurFmt}) en adéquation avec le tarif du ${data.produitCourt} et le profil (${data.profNaturelle}); rien à signaler.`,
        `Cotisation (${data.valeurFmt}) cohérente avec le risque couvert sur ce ${data.produitCourt} et la situation du client (${data.profNaturelle}); rien à déclarer.`,
        `Clôture sans suite : prime (${data.valeurFmt}) justifiée par le tarif du ${data.produitCourt}, profil (${data.profNaturelle}) conforme; RAS.`
      ], data, "SCEN_02");
    },
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Quittance émise sur le contrat ${data.libelleProduit || data.produit} (Police n°${data.police}${data.quittance ? `, Quittance n°${data.quittance}` : ''}, ${data.agence}).\n2. DÉCLENCHEUR : Prime Non-Vie de ${data.valeurFmt} ${data.depasseSeuil === false ? 'analysée au regard du' : 'excédant le'} seuil de ${rule.seuilDT.toLocaleString('fr-FR', { useGrouping: 'always' })} DT.\n3. ANALYSE KYC : Cohérence des revenus déclarés (${data.professionKyc || data.profession}) avec le paiement de la prime pour le produit ${data.produit}${data.valeurBienFmt && data.valeurBienDinars > 0 ? ` (valeur déclarée : ${data.valeurBienFmt})` : ''}. Mode d'encaissement régulier.`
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
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 30000000, seuilDT: 30000, label: "G1 - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 20000000, seuilDT: 20000, label: "G1 - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 40000000, seuilDT: 40000, label: "G2 - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 25000000, seuilDT: 25000, label: "G2 - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 60000000, seuilDT: 60000, label: "G3 - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 40000000, seuilDT: 40000, label: "G3 - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 100000000, seuilDT: 100000, label: "G4 - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 60000000, seuilDT: 60000, label: "G4 - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Clôture pour rachat justifié (${data.valeurFmt}) : ancienneté du ${data.produitCourt} vérifiée, fonds virés au souscripteur; rien à signaler.`,
      `Opération de rachat (${data.valeurFmt}) cohérente avec l'épargne constituée, règlement vers le titulaire; rien à déclarer.`
    ], data, "SCEN_03"),
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Rachat sur contrat d'assurance vie ${data.libelleProduit || data.produit} (Police n°${data.police}, ${data.agence}).\n2. DÉCLENCHEUR : Rachat de ${data.valeurFmt} supérieur au seuil de ${rule.seuilDT.toLocaleString('fr-FR', { useGrouping: 'always' })} DT.\n3. ANALYSE KYC : Ancienneté du contrat, motif du rachat, RIB bénéficiaire vérifié et traçabilité des primes de ${data.produit}.`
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
      `Clôture pour faux positif : client résidant et actif en Tunisie (${data.profNaturelle}), criblage sanctions négatif; rien à déclarer.`,
      `Résidence fiscale et activité établies en Tunisie (${data.profNaturelle}), aucune correspondance sanctions / PPE; rien à signaler.`
    ], data, "SCEN_04"),
    noteInvestigationTemplate: (data) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Souscription du produit ${data.libelleProduit || data.produit} (Police n°${data.police}, ${data.agence}).\n2. DÉCLENCHEUR : Alerte GAFI / Pays à haut risque (${data.pays}).\n3. DILIGENCES RENFORCÉES : application de l'article 7 du Règlement CGA n°02/2019 ; vérifier aussi les critères PPE prévus aux articles 8 et 11, si applicables. Ayant droit économique vérifié, absence de statut PEP/PPE, criblage listes sanctions gel des avoirs négatif pour le contrat ${data.produit}.`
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
        `Clôture pour opération cohérente : relèvement du capital (${data.valeurFmt})${p ? ` et prime versée de ${p}` : ""} justifiés par l'épargne (${data.profNaturelle}); rien à signaler.`,
        `Hausse de capital (${data.valeurFmt})${p ? ` pour un versement de ${p}` : ""} en phase avec l'évolution patrimoniale (${data.profNaturelle}); rien à déclarer.`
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
      `Clôture sur justificatif : rachat anticipé (${data.delai_jours || '< 90'} j) motivé par un besoin documenté, reversé au compte d'origine; rien à déclarer.`,
      `Désengagement rapide (${data.delai_jours || '< 90'} j) justifié sur pièces, remboursement tracé vers l'émetteur initial; rien à signaler.`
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
      `Clôture pour situation familiale justifiée : modifications de bénéficiaire documentées sur pièces; rien à signaler.`,
      `Désignations successives expliquées par un changement familial justifié au dossier; rien à déclarer.`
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
      { id: 3, groupe: "groupe3", seuilMillimes: 800000000, seuilDT: 800000, label: "G3 (Retraité) : Capital > 800 000 DT" },
      { id: 4, groupe: "groupe4", seuilMillimes: 1000000000, seuilDT: 1000000, label: "G4 (Chef d'entreprise / Prof libérale) : Capital > 1 000 000 DT" }
    ],
    motifClotureTemplate: (data) => {
      const p = data.primeFmt;
      return pickPhrase([
        `Clôture pour dossier cohérent : valeur assurée (${data.valeurFmt})${p ? `, prime payée de ${p}` : ""} en rapport avec le bien garanti et le profil (${data.profNaturelle}); rien à signaler.`,
        `Capital habitation (${data.valeurFmt})${p ? ` pour une cotisation de ${p}` : ""} conforme à l'expertise du logement et au profil (${data.profNaturelle}); rien à déclarer.`,
        `Clôture sans suite : garanties (${data.valeurFmt}${p ? `, prime réglée de ${p}` : ""}) justifiées par le bien assuré, client (${data.profNaturelle}); RAS.`
      ], data, "SCEN_08");
    },
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Contrat multirisque habitation ${data.libelleProduit || data.produit} (Police n°${data.police}${data.quittance ? `, Quittance n°${data.quittance}` : ''}, ${data.agence}).\n2. DÉCLENCHEUR : Capital garanti (${data.valeurFmt}) ${data.depasseSeuil === false ? 'examiné au regard du' : 'supérieur au'} seuil de ${rule.seuilDT.toLocaleString('fr-FR', { useGrouping: 'always' })} DT.\n3. CONTRÔLE : Titre de propriété et cohérence de l'expertise pour le logement couvert par le produit ${data.produit}.`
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
      `Clôture pour projets familiaux distincts : polices multiples cohérentes avec l'épargne du client (${data.profNaturelle}); rien à signaler.`,
      `Cumul des souscriptions adapté aux revenus déclarés (${data.profNaturelle}); rien à déclarer.`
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
        label: "Montant unitaire > 5 000 DT (5 000 000 millimes) ET (MODE_PAIEMENT = ESPECE OU M = 1)"
      },
      {
        id: 2,
        seuilMillimes: 10000000,
        seuilDT: 10000,
        seuilUnitaireMaxDT: 5000,
        dureeAns: 1,
        modesEspeces: ["ESPECE", "ESPEC", "1", 1],
        label: "Primes espèces unitaires <= 5 000 DT ET somme des primes encaissées sur 1 an > 10 000 DT"
      }
    ],
    motifClotureTemplate: (data) => {
      if (data.isFractionnement1An) {
        return pickPhrase([
          `Clôture après justificatif sur cumul annuel espèces (${data.valeurFmt} sur 1 an via règlements <= 5 000 DT) cohérent avec les polices actives du client (${data.profNaturelle}); rien à signaler.`,
          `Cumul des primes espèces sur 1 an (${data.valeurFmt}) justifié par les échéances régulières sur ${data.produitCourt} (${data.profNaturelle}), fractionnement écarté; rien à déclarer.`
        ], data, "SCEN_10_CUMUL1Y");
      }
      return pickPhrase([
        `Clôture pour opération conforme : encaissement espèces (${data.valeurFmt}) compatible avec le profil (${data.profNaturelle}), aucun fractionnement; rien à signaler.`,
        `Règlement comptant de ${data.valeurFmt} justifié par l'activité (${data.profNaturelle}) sur ce ${data.produitCourt}; rien à déclarer.`,
        `Clôture sans suite : versement espèces (${data.valeurFmt}) cohérent avec les flux du client (${data.profNaturelle}); RAS.`
      ], data, "SCEN_10");
    },
    noteInvestigationTemplate: (data) =>
      data.isFractionnement1An
        ? `1. OBJET DU CONTRÔLE & PRODUIT : Encaissements multiples en espèces sur contrat ${data.libelleProduit || data.produit} (Police n°${data.police}, ${data.agence}).\n2. DÉCLENCHEUR : Primes unitaires en espèces <= 5 000 DT dont la somme encaissée sur 1 an (${data.valeurFmt}) dépasse le seuil de 10 000 DT.\n3. CONTRÔLE : Vérifier l'absence de fractionnement destiné à contourner le seuil de 5 000 DT, l'origine des liquidités et la cohérence avec la profession ${data.professionKyc || data.profession}.`
        : `1. OBJET DU CONTRÔLE & PRODUIT : Encaissement au comptant sur contrat ${data.libelleProduit || data.produit} (Police n°${data.police}, ${data.agence}).\n2. DÉCLENCHEUR : Paiement en liquidités de ${data.valeurFmt} (repère espèces de 5 000 DT pour vigilance renforcée, art. 7 du Règlement CGA n°02/2019 ; ce seuil n'est pas une interdiction de paiement).\n3. CONTRÔLE : Justification des espèces, cohérence avec la profession ${data.professionKyc || data.profession} et proportionnalité de la prime pour le produit ${data.produit}.`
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
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 70000000, seuilDT: 70000, label: "G1 (Élève/Étudiant/Sans prof/Indép) - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 50000000, seuilDT: 50000, label: "G1 (Élève/Étudiant/Sans prof/Indép) - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 150000000, seuilDT: 150000, label: "G2 (Salarié/Fonctionnaire) - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 100000000, seuilDT: 100000, label: "G2 (Salarié/Fonctionnaire) - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 200000000, seuilDT: 200000, label: "G3 (Retraité) - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 160000000, seuilDT: 160000, label: "G3 (Retraité) - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 500000000, seuilDT: 500000, label: "G4 (Chef d'ent./Prof. lib.) - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 250000000, seuilDT: 250000, label: "G4 (Chef d'ent./Prof. lib.) - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => {
      const p = data.primeFmt;
      return pickPhrase([
        `Clôture pour dossier cohérent : capital au terme (${data.valeurFmt})${p ? ` avec une prime payée de ${p}` : ""} proportionné au profil (${data.profNaturelle}); rien à signaler.`,
        `Montant garanti (${data.valeurFmt})${p ? ` pour une cotisation de ${p}` : ""} en phase avec l'effort d'épargne (${data.profNaturelle}); rien à déclarer.`
      ], data, "SCEN_11");
    },
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Capitalisation / Épargne ${data.libelleProduit || data.produit} (Police n°${data.police}${data.agence ? `, ${data.agence}` : ""}).\n2. DÉCLENCHEUR : Capital en fin de contrat de ${data.valeurFmt} supérieur au seuil de ${rule.seuilDT.toLocaleString('fr-FR', { useGrouping: 'always' })} DT.\n3. ANALYSE : Solvabilité de l'adhérent et conformité de la clause bénéficiaire sur le contrat ${data.produit}.`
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
      { id: 1, groupe: "groupe1", risqueEleve: false, seuilMillimes: 1300000, seuilDT: 1300, label: "G1 - Risque Normal/Modéré" },
      { id: 2, groupe: "groupe1", risqueEleve: true, seuilMillimes: 800000, seuilDT: 800, label: "G1 - Risque Élevé" },
      { id: 3, groupe: "groupe2", risqueEleve: false, seuilMillimes: 3000000, seuilDT: 3000, label: "G2 - Risque Normal/Modéré" },
      { id: 4, groupe: "groupe2", risqueEleve: true, seuilMillimes: 1500000, seuilDT: 1500, label: "G2 - Risque Élevé" },
      { id: 5, groupe: "groupe3", risqueEleve: false, seuilMillimes: 3500000, seuilDT: 3500, label: "G3 - Risque Normal/Modéré" },
      { id: 6, groupe: "groupe3", risqueEleve: true, seuilMillimes: 2500000, seuilDT: 2500, label: "G3 - Risque Élevé" },
      { id: 7, groupe: "groupe4", risqueEleve: false, seuilMillimes: 7000000, seuilDT: 7000, label: "G4 - Risque Normal/Modéré" },
      { id: 8, groupe: "groupe4", risqueEleve: true, seuilMillimes: 3500000, seuilDT: 3500, label: "G4 - Risque Élevé" },
    ],
    motifClotureTemplate: (data) => pickPhrase([
      `Clôture pour versements réguliers : primes (${data.valeurFmt}) en ligne avec les capacités d'épargne (${data.profNaturelle}); rien à signaler.`,
      `Cumul des versements (${data.valeurFmt}) cohérent avec les revenus du souscripteur (${data.profNaturelle}); rien à déclarer.`
    ], data, "SCEN_12"),
    noteInvestigationTemplate: (data, rule) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Primes versées sur contrat ${data.libelleProduit || data.produit} (Police n°${data.police}${data.agence ? `, ${data.agence}` : ""}).\n2. DÉCLENCHEUR : Primes cumulées de ${data.valeurFmt} excédant le seuil de ${rule.seuilDT.toLocaleString('fr-FR', { useGrouping: 'always' })} DT.\n3. CONTRÔLE : Adéquation des versements avec les justificatifs de revenus pour le produit ${data.produit}.`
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
      `Clôture pour avance contractuelle (${data.valeurFmt}) conforme et motivée par un besoin ponctuel; rien à signaler.`,
      `Demande d'avance (${data.valeurFmt}) justifiée sur un contrat régulier, client connu; rien à déclarer.`
    ], data, "SCEN_13"),
    noteInvestigationTemplate: (data) =>
      `1. OBJET DU CONTRÔLE & PRODUIT : Demande d'avance sur contrat ${data.libelleProduit || data.produit} (Police n°${data.police}${data.agence ? `, ${data.agence}` : ""}).\n2. DÉCLENCHEUR : Avance de ${data.valeurFmt} sur contrat vie.\n3. CONTRÔLE : Respect des critères d'avance sur ${data.produit} et régularité des flux antérieurs.`
  }
];

export default AML_SCENARIOS;
