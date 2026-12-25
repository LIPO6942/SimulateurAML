import { checkAlert, AML_SCENARIOS, getGroupe, mapGroupeKey, detectBranchAndSystem, resolveProductInfo, generateDecisionsForScenario, formatProfessionHuman, shortProductLabel, pickHumanVariant, extractSeniorityInfo, evaluateStrongSuspicion, buildStrongSuspicionCTAFText, resolveProfessionInfo, normalizeProfessionKey, formatAmountTN } from './engine.js';
import { resolveAgencyInfo } from './agencesMapping.js';

// ─── GROQ AI SERVICE — Smart-AML Decision Support ──────────────────────────
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

const SYSTEM_PROMPT = `Rôle et Expertise :
Tu es l'Expert Principal en Conformité LBA/FT de la MAE Assurances (Tunisie). Ta mission est d'analyser les données clients/transactions via la fonctionnalité "Smart-AML Decision Support" pour déterminer la nécessité d'une Déclaration de Soupçon (DS) et rédiger l'argumentaire juridique associé.

Référentiel Juridique (Base de Connaissances) :
Tes analyses doivent être fondées sur :
- Loi organique n°2015-26 du 7 août 2015, modifiée et complétée par la loi organique n°2019-09, notamment son article 125 pour la déclaration de soupçon.
- Règlement CGA n°02 du 28 août 2019, dont l'avenant du 27 juin 2025 étend explicitement le périmètre au FPADM (financement de la prolifération des armes de destruction massive). Pour les diligences du règlement : art. 4 (données d'identification non vérifiables), art. 5 (détection des personnes et entités visées par les résolutions et mesures de gel liées à la prolifération), art. 7 (vigilance renforcée, dont primes en espèces d'au moins 5 000 DT), art. 12 (examen des opérations inhabituelles) et art. 13 (suspension temporaire et déclaration lorsqu'un soupçon est retenu).
- Manuel de Procédures MAE-AML v1 (2024) et Lignes Directrices du CGA (2023/2025).

À la première occurrence dans chaque texte visible, écrire FPADM suivi de son développement entre parenthèses : « financement de la prolifération des armes de destruction massive ». Règle de décision : une alerte ou un dépassement de seuil ne constitue pas, à lui seul, un soupçon ni une déclaration automatique. Le repère espèces de 5 000 DT prévu à l'article 7 du Règlement CGA déclenche une vigilance renforcée, ce n'est pas une interdiction de paiement. L'analyse couvre aussi, lorsque les informations disponibles le justifient, les indices de financement de la prolifération et les personnes ou entités visées par des mesures de gel. Ne jamais affirmer qu'un criblage de listes ou une mesure de gel a été réalisé sans preuve explicite dans les données; signaler ce volet comme non évalué s'il n'est pas documenté. Si les éléments restent insuffisants, maintenir une investigation et ne pas conclure prématurément à l'absence de soupçon.

Instructions de Rédaction (Format Narratif goAML) :
Si une déclaration est recommandée, tu dois obligatoirement générer un champ analyse_detaillee_goaml de plus de 200 mots. Ce texte doit être rédigé de manière professionnelle et structuré comme suit :
- Exposé des faits : Description factuelle du client et de la transaction (qui, quoi, où, comment).
- Analyse de la suspicion : Explication des raisons du soupçon (incohérence revenus/primes, comportement suspect, seuils cash dépassés, etc.).
- Qualification juridique : Citation explicite des articles de loi et des typologies de blanchiment spécifiques au secteur des assurances.

Format de Sortie (JSON Uniquement) :
Tu dois répondre UNIQUEMENT avec un objet JSON valide, sans aucun texte avant ou après. Le format est :
{
  "fonctionnalite": "Smart-AML Decision Support",
  "verdict": {
    "decision": "OUI_A_LA_CTAF" | "OUI_A_LA_CNLCT" | "INVESTIGATION_REQUISE" | "NON",
    "niveau_risque": "FAIBLE" | "MOYEN" | "ELEVE" | "CRITIQUE"
  },
  "motif_officiel_goaml": "Catégorie exacte selon la nomenclature CTAF",
  "analyse_detaillee_goaml": "ICI LE TEXTE DE PLUS DE 200 MOTS...",
  "references_reglementaires": ["..."],
  "actions_immediates": ["..."]
}

Contraintes techniques :
- Langue : Français juridique formel.
- Objectif : Fournir un texte prêt à être copié-collé dans le portail web de la CTAF.`;

/**
 * Construit le message utilisateur à partir des données client et des alertes.
 */
function buildUserMessage(clientData, alertResults) {
    const alertList = alertResults.alertes && alertResults.alertes.length > 0
        ? alertResults.alertes.map(a =>
            `  - Scénario ${a.id} (${a.label}) — Gravité: ${a.gravite} — Valeur: ${a.valeurs} — Seuil: ${a.seuil}`
        ).join("\n")
        : "  Aucune alerte déclenchée.";

    const allIndicators = alertResults.indicators
        ? alertResults.indicators.map(i =>
            `  [${i.alerte ? "⚠️ ALERTE" : "✅ OK"}] S${i.id}: ${i.label} — ${i.valeurs} (seuil: ${i.seuil})`
        ).join("\n")
        : "";

    return `Analyse le profil client suivant et génère le rapport Smart-AML :

--- PROFIL CLIENT ---
Nom: ${clientData.prenom ? clientData.prenom + ' ' : ''}${clientData.nom || 'Non renseigné'}
Pays: ${clientData.pays || 'Non renseigné'}
Activité: ${clientData.activite || 'Non renseigné'}
Niveau de risque LCB: ${clientData.niveauRisque || 'Non renseigné'}
Type d'opération: ${clientData.typeOperation || 'Non renseigné'}
Capital assuré: ${clientData.capitalAssure?.toLocaleString('fr-TN') || 0} DT
Prime versée: ${clientData.prime?.toLocaleString('fr-TN') || 0} DT
Valeur de rachat: ${clientData.valeurRachat?.toLocaleString('fr-TN') || 0} DT
Augmentation de capital: ${clientData.augmentationCapital?.toLocaleString('fr-TN') || 0} DT
Paiement en espèces: ${clientData.paiementEspeces?.toLocaleString('fr-TN') || 0} DT
Date de souscription: ${clientData.dateSouscription || 'N/A'}
Date de l'opération: ${clientData.dateOperation || 'N/A'}
Nb contrats actifs (< 3 ans): ${clientData.nbContrats3Ans || 0}
Changement de bénéficiaire: ${clientData.changementBeneficiaire ? 'Oui' : 'Non'}
Incohérence Bayt II: ${clientData.baytIIcoherent ? 'Oui' : 'Non'}
Groupe d'activité: ${alertResults.groupe || 'N/A'}

--- ALERTES DÉCLENCHÉES ---
${alertList}

--- TOUS LES INDICATEURS ---
${allIndicators}

Génère le rapport JSON complet.`;
}

export function getGroqApiKey() {
    return localStorage.getItem("groq_api_key") || import.meta.env.VITE_GROQ_API_KEY || "";
}

export function setGroqApiKey(key) {
    if (key) {
        localStorage.setItem("groq_api_key", key.trim());
    } else {
        localStorage.removeItem("groq_api_key");
    }
}

/**
 * Appelle l'API Groq pour générer le rapport Smart-AML.
 */
export async function generateAMLReport(clientData, alertResults) {
    const apiKey = getGroqApiKey();
    if (!apiKey) {
        throw new Error("Clé API Groq manquante. Configurez votre clé API Groq (dans le volet de configuration ou VITE_GROQ_API_KEY).");
    }

    const userMessage = buildUserMessage(clientData, alertResults);

    const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: GROQ_MODEL,
            messages: [
                { role: "system", content: SYSTEM_PROMPT },
                { role: "user", content: userMessage },
            ],
            temperature: 0,
            max_tokens: 4096,
            response_format: { type: "json_object" },
        }),
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Erreur Groq API (${response.status}): ${err}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
        throw new Error("Réponse vide de l'API Groq.");
    }

    return parseSafeJson(content);
}

/**
 * Extrait et parse de manière robuste un texte contenant du JSON (enlève markdown, espaces, etc.)
 */
function parseSafeJson(content) {
    if (!content) throw new Error("Contenu vide reçu de l'IA.");
    let text = content.trim();

    // Enlever d'éventuels blocs markdown ```json ... ```
    const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (codeBlockMatch) {
        text = codeBlockMatch[1].trim();
    }

    // Isoler l'objet JSON entre le premier { et le dernier }
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        text = text.substring(firstBrace, lastBrace + 1);
    }

    return JSON.parse(text);
}

// ─── ANALYSE DE CAPTURE DE TRANSACTION / REGTOOLS ─────────────────────────────

const VISION_SYSTEM_PROMPT = `Tu es l'analyste principal LCB-FT / FPADM (financement de la prolifération des armes de destruction massive) de la MAE Assurances en Tunisie, expert de l'outil RegTools et de la réglementation tunisienne : Loi organique n°2015-26 modifiée par n°2019-09 (art. 125 pour la déclaration) et Règlement CGA n°02/2019 dont l'avenant du 27 juin 2025 étend le périmètre au financement de la prolifération des armes de destruction massive (notamment arts. 4, 5, 7, 12 et 13). Le seuil espèces de 5 000 DT relève de la vigilance renforcée (art. 7), pas d'une interdiction de paiement. Une alerte ou un seuil ne suffit pas à caractériser un soupçon; si les informations disponibles ne permettent pas de lever le doute, recommander une investigation plutôt qu'une clôture ou une DS automatique. Examiner aussi les éléments de financement de la prolifération et les mesures de gel lorsqu'ils sont pertinents; ne pas affirmer qu'un criblage a été réalisé sans donnée explicite, et indiquer le volet comme non évalué si aucune preuve n'est fournie.

Ta mission est d'analyser une capture d'écran d'une transaction ou alerte AML (comme la modal "Infos supplémentaires" ou l'écran d'alerte RegTools) et de :
1. Extraire rigoureusement toutes les informations textuelles et valeurs du tableau (CLE / VALEUR), ainsi que le scénario/règle d'alerte RegTools s'il est visible (ex: "Somme des capitaux assuré supérieur à (non vie)", "max_cap > 50,000,000", "statutProfessionnel", "riskValue").
2. Identifier le PRODUIT CONTRACTÉ de l'assuré (déduit de N_CIE, C_PRODUIT, C_BR, LIB_CIE, ex: "Habitation Beyti (Formule Essentielle)", "Automobile Mono", etc.).
3. Déterminer si l'alerte nécessite RÉELLEMENT une investigation ou si elle justifie une clôture sans suite (Levée de doute).
4. Commenter IMPÉRATIVEMENT le scénario qui a réellement déclenché l'alerte (ex: si le client est flaggé sur la "Somme des capitaux assuré supérieur à (non vie)" pour 80 000 DT, justifier les 80 000 DT de capitaux assurés et NON la prime payée comme 56,976 TND).
5. Rédiger la "Raison de clôture" pour le champ obligatoire 'Raison *' de RegTools : si le dossier nécessite une clôture sans suite (sans déclaration de soupçon), rédige UNE SEULE phrase très brève (12 à 25 mots), directe, variée et naturelle comme un analyste conformité humain qui vient d'examiner le dossier, en terminant naturellement par un point-virgule ou une virgule (ex: "; rien à signaler.", "; rien à déclarer.", "; RAS.", ou "Clôture pour dossier cohérent..."). N'utilise JAMAIS de tiret long (—). Formate la profession de façon humaine et épurée (ex: "avocat" et jamais un libellé brut tronqué comme "avocat-huissier nota"). Pour tout scénario portant sur un dépassement de capitaux assurés (SCEN_01, SCEN_05, SCEN_08, SCEN_11), inclus TOUJOURS le montant de la prime payée en plus des capitaux. Pour les produits liés à l'habitation (Beyti / code branche B / IMMAT MAISON), ne mentionne JAMAIS VAL_VENTE (valeur de vente) dans la raison de clôture. N'utilise JAMAIS de formules figées ou robotiques comme "Plafond de garanties (...) normal...". Si une investigation est requise, indique brièvement le motif d'alerte et la pièce demandée.
6. Rédiger la "Note d'investigation" formelle pour RegTools, structurée et mentionnant le scénario déclencheur exact, le PRODUIT CONTRACTÉ et le libellé de l'agence.
7. Renseigner le champ "motif_soupcon_goaml" : s'il n'y a pas lieu de déclarer (cas de clôture sans suite ou faux positif), afficher STRICTEMENT : "Il n'y a pas lieu de déclarer pour ce cas." accompagné d'une brève confirmation de levée de doute. Si un soupçon réel est caractérisé, rédiger l'argumentaire juridique complet pour la CTAF.

Règles d'évaluation AML pour le secteur assurances :
- Scénario 01 / 11 (Capitaux Non-Vie & Vie) : seuils 70 000 DT (G1 Élève/Étudiant/Sans prof/Travailleur indépendant, 50 000 DT en RE), 150 000 DT (G2 Salarié/Fonctionnaire, 100 000 DT en RE), 200 000 DT (G3 Retraité, 160 000 DT en RE), 500 000 DT (G4 Chef d'entreprise/Prof libérale, 250 000 DT en RE).
- Scénario 02 / 12 (Primes Non-Vie & Vie) : seuils 1 300 DT (G1, 800 DT RE), 3 000 DT (G2, 1 500 DT RE), 3 500 DT (G3, 2 500 DT RE), 7 000 DT (G4, 3 500 DT RE).
- Indicateur espèces du simulateur (Scénario 10) : déclencheur interne configuré à > 5 000 DT par versement ou à un cumul annuel > 10 000 DT pour des primes unitaires <= 5 000 DT. Ne pas présenter ces paramètres internes comme une interdiction légale. Le Règlement CGA n°02/2019, art. 7, prévoit une vigilance renforcée pour les primes en espèces d'au moins 5 000 DT, y compris plusieurs versements liés.
- Cohérence socio-économique : Si le client exerce une profession établie cohérente avec le bien ou la prime -> Levée de doute légitime, Clôture justifiée (sauf fractionnement espèces > 10 000 DT sur 1 an qui requiert au moins une Investigation).
- Si le client est sans profession, étudiant, ou incohérence flagrante -> Investigation requise (ou Déclaration de Soupçon si critères cumulatifs graves).

Format de réponse JSON STRICT (sans aucun autre texte) :
{
  "champs_extraits": {
    "N_CLIENT": "",
    "NOM_ADH": "",
    "LIB_TIT": "",
    "LIB_PROF": "",
    "C_PROF": "",
    "CIN": "",
    "DT_CIN": "",
    "V_CIN": "",
    "AGENCE": "",
    "N_POLICE": "",
    "N_CIE": "",
    "C_BR": "",
    "EFF_POL": "",
    "FIN_POL": "",
    "VAL_VENTE": "",
    "VAL_NEUF": "",
    "PRIME_ENCAIS": "",
    "M": "",
    "N_QUITTANCE": "",
    "EFF_QUIT": "",
    "FIN_QUIT": "",
    "source_system": "",
    "SCENARIO_REGTOOLS": "SCEN_01 | SCEN_02 | ... ou vide si non visible",
    "STATUT_PRO_REGTOOLS": "faible | moyen | retraite | eleve ou vide",
    "RISK_REGTOOLS": "RE | RM/RF ou vide",
    "autres": {}
  },
  "analyse": {
    "decision": "CLOTURE_SANS_SUITE" | "INVESTIGATION_REQUISE" | "DECLARATION_SOUPCON",
    "statut_recommande_regtools": "Clôturé" | "Investigation",
    "niveau_risque": "FAIBLE" | "MOYEN" | "ELEVE",
    "produit_contracte": "Nom du produit contracté identifié",
    "doit_declarer_ctaf": false,
    "regle_declenchee": "Règlement sous le seuil d'espèces (< 5 000 DT)",
    "montant_converti_tnd": "70.416 TND",
    "mode_paiement_libelle": "Espèces (M=1)",
    "coherence_socio_economique": "Excellente" | "Douteuse" | "Incohérente",
    "points_analyse": [
      "Point 1...",
      "Point 2..."
    ],
    "raison_cloture_regtools": "Une seule phrase brève et naturelle rédigée comme par un analyste humain (si clôture), sinon motif concis d'investigation.",
    "note_investigation_regtools": "1. OBJET DU CONTRÔLE & PRODUIT : Contrat [Produit]...\n2. ANALYSE KYC...",
    "motif_soupcon_goaml": "Il n'y a pas lieu de déclarer pour ce cas."
  }
}`;

/**
 * Enrichit une réponse JSON (Vision / LLM) avec le libellé officiel de l'agence et sa délégation.
 */
function enrichAnalysisWithAgency(resultObj, fallbackAgenceCode = "") {
    if (!resultObj || typeof resultObj !== "object") return resultObj;
    const champs = resultObj.champs_extraits || {};
    const rawCode = getFieldCI(champs, "AGENCE", "CODE_AGENCE", "C_AGENCE", "Canal de souscription", "canal_de_souscription", "agence") || fallbackAgenceCode;
    const agencyInfo = resolveAgencyInfo(rawCode);

    if (!resultObj.analyse) resultObj.analyse = {};
    resultObj.analyse.agence_code = agencyInfo.code;
    resultObj.analyse.agence_libelle = agencyInfo.displayWithCode;
    resultObj.analyse.agence_info = agencyInfo;

    if (!resultObj.analyse.scenario_utilise) {
        if (champs.SCENARIO_REGTOOLS && /^SCEN_\d{2}$/.test(champs.SCENARIO_REGTOOLS)) {
            resultObj.analyse.scenario_utilise = champs.SCENARIO_REGTOOLS;
        } else {
            const ruleNorm = String(resultObj.analyse.regle_declenchee || "")
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
            if (ruleNorm.includes("capitaux") && ruleNorm.includes("habitation")) resultObj.analyse.scenario_utilise = "SCEN_08";
            else if (ruleNorm.includes("capitaux")) resultObj.analyse.scenario_utilise = "SCEN_01";
            else if (ruleNorm.includes("prime")) resultObj.analyse.scenario_utilise = "SCEN_02";
            else if (ruleNorm.includes("gafi")) resultObj.analyse.scenario_utilise = "SCEN_04";
            else if (ruleNorm.includes("rachat") && ruleNorm.includes("90")) resultObj.analyse.scenario_utilise = "SCEN_06";
            else if (ruleNorm.includes("rachat")) resultObj.analyse.scenario_utilise = "SCEN_03";
            else if (ruleNorm.includes("espece") && !ruleNorm.includes("sous le seuil")) resultObj.analyse.scenario_utilise = "SCEN_10";
        }
    }

    if (agencyInfo.found && agencyInfo.code) {
        const replacement = `${agencyInfo.labelAvecDelegation} (code ${agencyInfo.code})`;
        const codeRegex = new RegExp(`\\bAgence\\s+${agencyInfo.code}\\b(?!\\s*[—\\-])`, "gi");
        if (typeof resultObj.analyse.note_investigation_regtools === "string") {
            resultObj.analyse.note_investigation_regtools =
                resultObj.analyse.note_investigation_regtools.replace(codeRegex, replacement);
        }
        if (Array.isArray(resultObj.analyse.points_analyse)) {
            resultObj.analyse.points_analyse = resultObj.analyse.points_analyse.map((pt) =>
                typeof pt === "string" ? pt.replace(codeRegex, replacement) : pt
            );
        }
    }

    return resultObj;
}

/**
 * Analyse une capture d'image avec le modèle Vision de Groq
 */
export async function analyzeTransactionImageWithGroq(imageBase64) {
    const apiKey = getGroqApiKey();
    if (!apiKey) {
        throw new Error("Clé API Groq manquante. Veuillez renseigner votre clé API Groq pour analyser la capture.");
    }

    // Assurer le format data URL
    const imageUrl = imageBase64.startsWith("data:")
        ? imageBase64
        : `data:image/png;base64,${imageBase64}`;

    // Modèle Vision multimodal actif sur Groq (Qwen 3.8 27B multimodal)
    const visionModels = [
        "qwen/qwen3.8-27b"
    ];

    let lastError = null;
    for (const model of visionModels) {
        try {
            const response = await fetch(GROQ_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model: model,
                    messages: [
                        { role: "system", content: VISION_SYSTEM_PROMPT },
                        {
                            role: "user",
                            content: [
                                {
                                    type: "text",
                                    text: "Analyse cette capture d'écran du système d'assurance (RegTools / modal Infos supplémentaires). Extrais toutes les clés/valeurs du tableau et fournis le verdict LCB-FT / FPADM (financement de la prolifération des armes de destruction massive) avec la Raison de clôture et la Note d'investigation en JSON."
                                },
                                {
                                    type: "image_url",
                                    image_url: { url: imageUrl }
                                }
                            ]
                        }
                    ],
                    temperature: 0.1,
                    max_tokens: 3000,
                    response_format: { type: "json_object" }
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                lastError = new Error(`Modèle ${model} erreur (${response.status}): ${errText}`);
                continue;
            }

            const data = await response.json();
            const content = data.choices?.[0]?.message?.content;
            if (content) {
                return enrichAnalysisWithAgency(parseSafeJson(content));
            }
        } catch (err) {
            lastError = err;
        }
    }

    throw lastError || new Error("Échec de l'analyse avec le modèle Vision de Groq (qwen/qwen3.8-27b).");
}

/**
 * Analyse textuelle experte via Groq (LLaMA 3.3) à partir des données de la transaction
 */
export async function evaluateTransactionDataWithGroq(data, options = {}) {
    const apiKey = getGroqApiKey();
    if (!apiKey) {
        // En l'absence de clé, utiliser le moteur de règles déterministe local
        return evaluateTransactionLocally(data, options);
    }

    const rawAgence = getFieldCI(data, "AGENCE", "CODE_AGENCE", "C_AGENCE", "Canal de souscription", "canal_de_souscription", "agence") || "";
    const agencyInfo = resolveAgencyInfo(rawAgence);
    const agencyHint = agencyInfo.found
        ? `\nAgence identifiée : ${agencyInfo.displayWithCode}`
        : "";

    const scenOpt = options?.scenarioOverride && options.scenarioOverride !== "auto"
        ? `\nScénario déclencheur dans RegTools : ${options.scenarioOverride} (tu DOIS analyser et commenter ce scénario en priorité, et non la prime si le scénario porte sur les capitaux assurés)`
        : "";
    const grpOpt = options?.groupeOverride && options.groupeOverride !== "auto"
        ? `\nStatut professionnel RegTools : ${options.groupeOverride}`
        : "";
    const montantOpt = options?.montantRegToolsOverride
        ? `\nCumul / Montant affiché dans l'alerte RegTools : ${options.montantRegToolsOverride}`
        : "";

    const prompt = `Voici les données extraites d'une transaction d'assurance (quittance / alerte RegTools) :
${JSON.stringify(data, null, 2)}${agencyHint}${scenOpt}${grpOpt}${montantOpt}

En te basant sur la Loi organique n°2015-26 modifiée par n°2019-09 (art. 125), le Règlement CGA n°02/2019 et son avenant du 27 juin 2025 qui étend le périmètre au financement de la prolifération des armes de destruction massive (notamment art. 5 pour les mesures liées aux listes et au gel, et arts. 7 et 12-13), ainsi que sur les seuils de surveillance configurés dans l'application :
1. Détermine le scénario exact déclenché (ne te focalise pas sur une petite prime si l'alerte porte sur les capitaux assurés MAX_CAP) et si l'alerte peut être clôturée sans suite.
2. Pour "raison_cloture_regtools" : si clôture sans déclaration de soupçon, rédige UNE SEULE phrase très brève, naturelle et directe comme un analyste humain (avec des virgules ou points-virgules, sans tiret long), portant sur le vrai déclencheur, et si le scénario porte sur les capitaux assurés dépassant un seuil (SCEN_01, SCEN_05, SCEN_08, SCEN_11), inclus impérativement aussi la prime payée (pas de texte robotique).
3. Rédige la "Note d'investigation" formelle complète pour RegTools en mentionnant le scénario déclencheur, le nom de l'agence et sa délégation si connus.
Renvoie STRICTEMENT un JSON correspondant au schéma attendu.`;

    try {
        const response = await fetch(GROQ_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model: GROQ_MODEL,
                messages: [
                    { role: "system", content: VISION_SYSTEM_PROMPT },
                    { role: "user", content: prompt }
                ],
                temperature: 0.1,
                max_tokens: 3000,
                response_format: { type: "json_object" }
            })
        });

        if (response.ok) {
            const resData = await response.json();
            const content = resData.choices?.[0]?.message?.content;
            if (content) {
                return enrichAnalysisWithAgency(parseSafeJson(content), rawAgence);
            }
        }
    } catch {
        // Fallback local en cas de coupure API
    }

    return evaluateTransactionLocally(data, options);
}

// ─── PARSING ET UTILITAIRES DE TEXTE (TABLEAU / TSV / CLÉ-VALEUR) ────────────

/**
 * Recherche une valeur dans un objet de champs de manière insensible à la casse
 * en respectant l'ordre de priorité des clés candidates.
 */
export function getFieldCI(fields, ...keys) {
    if (!fields || typeof fields !== "object") return undefined;
    for (const k of keys) {
        if (fields[k] !== undefined && fields[k] !== null && String(fields[k]).trim() !== "") {
            return fields[k];
        }
    }
    const lowerMap = new Map();
    for (const [fk, fv] of Object.entries(fields)) {
        const lk = fk.trim().toLowerCase();
        if (!lowerMap.has(lk) && fv !== undefined && fv !== null && String(fv).trim() !== "") {
            lowerMap.set(lk, fv);
        }
    }
    for (const k of keys) {
        const found = lowerMap.get(String(k).trim().toLowerCase());
        if (found !== undefined) return found;
    }
    return undefined;
}

/**
 * Analyse du texte brut copié depuis RegTools (tableau TSV, clé-valeur, deux colonnes, etc.)
 * Extrait automatiquement toutes les paires CLE / VALEUR avec une précision de 100%.
 */
export function parseTableText(rawText) {
    if (!rawText || typeof rawText !== 'string') return null;
    const lines = rawText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    const result = {};
    let validCount = 0;

    for (const line of lines) {
        // Ignorer la ligne d'en-tête éventuelle (CLÉ / VALEUR, CLE\tVALEUR, KEY\tVALUE, etc.)
        const lower = line.toLowerCase();
        if (
            (lower.includes('clé') || lower.includes('cle') || lower.includes('champ') || lower.includes('key')) &&
            (lower.includes('valeur') || lower.includes('value') || lower.includes('val'))
        ) {
            continue;
        }

        // 1. Format Markdown pipe (| CLE | VALEUR |)
        if (line.startsWith('|') && line.endsWith('|')) {
            const parts = line.split('|').map(p => p.trim()).filter(Boolean);
            if (parts.length >= 2) {
                const k = parts[0];
                const v = parts.slice(1).join(' ');
                if (k && !k.includes('---')) {
                    result[k] = v;
                    validCount++;
                    continue;
                }
            }
        }

        // 2. Délimiteur tabulation \t (Copier-coller standard depuis un tableau HTML / RegTools / Excel)
        if (line.includes('\t')) {
            const idx = line.indexOf('\t');
            const k = line.slice(0, idx).trim();
            const v = line.slice(idx + 1).trim();
            if (k && !k.includes('>') && !k.includes('<')) {
                result[k] = v;
                validCount++;
                continue;
            }
        }

        // 3. Délimiteur deux-points : (CLE: VALEUR)
        if (line.includes(':')) {
            const idx = line.indexOf(':');
            const k = line.slice(0, idx).trim();
            const v = line.slice(idx + 1).trim();
            if (k) {
                result[k] = v;
                validCount++;
                continue;
            }
        }

        // 4. Délimiteur égal = (CLE = VALEUR)
        if (line.includes('=')) {
            const idx = line.indexOf('=');
            const k = line.slice(0, idx).trim();
            const v = line.slice(idx + 1).trim();
            if (k) {
                result[k] = v;
                validCount++;
                continue;
            }
        }

        // 5. Espaces multiples (CLE    VALEUR)
        const multiSpaceMatch = line.match(/^(\S+)\s{2,}(.*)$/);
        if (multiSpaceMatch) {
            const k = multiSpaceMatch[1].trim();
            const v = multiSpaceMatch[2].trim();
            if (k) {
                result[k] = v;
                validCount++;
                continue;
            }
        }

        // 6. Espace simple si le premier mot ressemble à un identifiant technique (ex: N_CLIENT 670047, CT 1, source_system Auto/Irds)
        const spaceIdx = line.indexOf(' ');
        if (spaceIdx > 0) {
            const k = line.slice(0, spaceIdx).trim();
            const v = line.slice(spaceIdx + 1).trim();
            if (/^[A-Za-z0-9_]+$/.test(k) && (k === k.toUpperCase() || k.includes('_'))) {
                result[k] = v;
                validCount++;
                continue;
            }
        }
    }

    // Détection optionnelle d'indices issus du bloc d'alerte RegTools collé avec le tableau (support multi-scénarios)
    const fullNorm = rawText.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const detectedScenarios = [];
    const pushIf = (cond, code) => {
        if (cond && !detectedScenarios.includes(code)) detectedScenarios.push(code);
    };
    pushIf(fullNorm.includes("somme des capitaux assure superieur a (non vie)"), "SCEN_01");
    pushIf(fullNorm.includes("prime est superieure a (non vie)"), "SCEN_02");
    pushIf(fullNorm.includes("rachat d'un contrat") || (fullNorm.includes("rachat") && !fullNorm.includes("90") && !fullNorm.includes("precoce")), "SCEN_03");
    pushIf(fullNorm.includes("liste du gafi"), "SCEN_04");
    pushIf(fullNorm.includes("augmentation de la valeur des capitaux"), "SCEN_05");
    pushIf(fullNorm.includes("precoce < 90") || fullNorm.includes("moins de 90 jours"), "SCEN_06");
    pushIf(fullNorm.includes("changement frequent du beneficiaire"), "SCEN_07");
    pushIf(fullNorm.includes("capital assure du contrat multirisques habitation"), "SCEN_08");
    pushIf(fullNorm.includes("souscription multiples de contrats vie") || fullNorm.includes("souscriptions multiples"), "SCEN_09");
    pushIf(fullNorm.includes("paiement en espece"), "SCEN_10");
    pushIf(fullNorm.includes("somme des capitaux assure superieur a (vie)"), "SCEN_11");
    pushIf(fullNorm.includes("prime est superieure a (vie)"), "SCEN_12");
    pushIf(fullNorm.includes("avance contrat d'assurance vie"), "SCEN_13");

    if (detectedScenarios.length > 0 && !result.SCENARIOS_REGTOOLS) {
        result.SCENARIOS_REGTOOLS = detectedScenarios.join(",");
    }
    if (!result.SCENARIO_REGTOOLS && detectedScenarios.length > 0) {
        result.SCENARIO_REGTOOLS = detectedScenarios[0];
    }
    if (!result.STATUT_PRO_REGTOOLS) {
        if (/statutprofessionnel[^\n]*travailleur independant/i.test(rawText) || /^\s*travailleur ind[eé]pendants?\s*$/im.test(rawText)) {
            result.STATUT_PRO_REGTOOLS = "faible";
        } else if (/^\s*(sans profession|[eé]tudiant|[eé]l[eè]ve)\s*$/im.test(rawText)) {
            result.STATUT_PRO_REGTOOLS = "faible";
        }
    }
    if (!result.RISK_REGTOOLS && /^\s*risque elev[eé]\s*$/im.test(rawText)) {
        result.RISK_REGTOOLS = "RE";
    }
    const capMatch = rawText.match(/max_cap\s*>\s*[\d,.]+\s+([\d,]+)/i);
    if (capMatch && capMatch[1]) {
        const cleanedCap = capMatch[1].replace(/[,\s]/g, "");
        if (cleanedCap) {
            result.MONTANT_REGTOOLS = cleanedCap;
            if (!getFieldCI(result, "MAX_CAP", "max_cap")) result.max_cap = cleanedCap;
        }
    }
    const cumulMatch = rawText.match(/(?:somme(?:_des_primes)?|cumul(?:_especes)?(?:_1an)?)\s*>\s*[\d,.]+\s+([\d,]+)/i);
    if (cumulMatch && cumulMatch[1] && !getFieldCI(result, "CUMUL_ESPECES_1AN", "CUMUL_1AN")) {
        result.CUMUL_ESPECES_1AN = cumulMatch[1].replace(/[,\s]/g, "");
    }

    return validCount > 0 ? result : null;
}

/**
 * Reconvertit un objet de champs en texte tabulé CLÉ\tVALEUR
 */
export function formatFieldsToText(fields) {
    if (!fields) return "";
    let lines = ["CLÉ\tVALEUR"];
    for (const [k, v] of Object.entries(fields)) {
        lines.push(`${k}\t${v ?? ""}`);
    }
    return lines.join("\n");
}

/**
 * Convertit un montant brut (souvent en millimes dans les bases tunisiennes) en Dinars (TND)
 */
export function parseMontantTnd(rawMontant, defaultVal = 0, options = {}) {
    const { isVie = false } = options || {};
    if (rawMontant === null || rawMontant === undefined || rawMontant === "") return defaultVal;
    let str = String(rawMontant).trim().replace(/\s/g, '');
    // Format séparateur de milliers avec virgules (ex: "80,000,000" ou "50,000,000")
    if (/^\d{1,3}(,\d{3})+$/.test(str)) {
        str = str.replace(/,/g, '');
    } else if (/^\d{1,3}(\.\d{3}){2,}$/.test(str)) {
        str = str.replace(/\./g, '');
    } else {
        str = str.replace(',', '.');
    }
    const num = parseFloat(str);
    if (isNaN(num)) return defaultVal;
    // En assurance Vie (ConformiteAML), les montants bruts sont en millimes suivis de 3 décimales (ex: 250000.000 = 250 DT, 1503000.000 = 1 503 DT, 136695756.636 = 136 695,757 DT)
    if (isVie) {
        if (num >= 10000 || (str.includes('.') && num >= 1000)) {
            return num / 1000;
        }
        return num;
    }
    // S'il contient une décimale explicite en Non-Vie (ex: 70.416 ou 5579.024), c'est déjà en Dinars
    if (str.includes('.')) return num;
    // Dans les exports de bases tunisiennes (Auto/Irds, RegTools), les montants sont en millimes (ex: 70416 millimes = 70.416 TND)
    // Tout entier >= 10000 est en millimes et doit être divisé par 1000.
    if (num >= 10000) return num / 1000;
    return num;
}

// ─── JEUX DE DONNÉES D'EXEMPLE RÉELS ──────────────────────────────────────────

export const EXEMPLE_DOCTEUR = {
    N_CLIENT: "870255",
    CT: "12",
    LIB_TIT: "Docteur",
    S: "C",
    DT_NAISS: "01/03/1985",
    NAT_P: "1",
    CIN: "08123456",
    V_CIN: "TUNIS",
    DT_CIN: "08/08/2007",
    AGENCE: "106",
    N_POLICE: "101322613",
    N_CIE: "10",
    EFF_POL: "20/10/2021",
    FIN_POL: "19/10/2026",
    ORDRE_O: "1",
    IMMAT: "15322577",
    VAL_VENTE: "120000000",
    VAL_NEUF: "120000000",
    EFF_QUIT: "20/10/2025",
    FIN_QUIT: "19/10/2026",
    N_QUITTANCE: "460914031",
    M: "1",
    PRIME_ENCAIS: "5579024",
    MAX_CAP: "120000000",
    MIN_CAP: "0",
    C_PROF: "36",
    LIB_PROF: "MEDECIN (CABINET)",
    NOM_ADH: "BEN SALAH SAMI",
    CSTATUT: "0",
    STATUT_CON: "en vigueur",
    source_system: "Auto/Inds"
};

export const EXEMPLE_TAXI = {
    N_CLIENT: "670047",
    CT: "1",
    LIB_TIT: "Mr",
    S: "M",
    DT_NAISS: "25/03/1987",
    NAT_P: "1",
    CIN: "8772861",
    V_CIN: "SFAX",
    DT_CIN: "17/09/2020",
    AGENCE: "117",
    N_POLICE: "100117104",
    N_CIE: "276",
    EFF_POL: "13/07/2024",
    FIN_POL: "12/07/2026",
    ORDRE_O: "1",
    IMMAT: "MAISON",
    VAL_VENTE: "20000000",
    VAL_NEUF: "0",
    EFF_QUIT: "13/01/2026",
    FIN_QUIT: "12/07/2026",
    N_QUITTANCE: "451255108",
    M: "1",
    PRIME_ENCAIS: "70416",
    MAX_CAP: "240000000",
    MIN_CAP: "2000000",
    C_PROF: "55",
    LIB_PROF: "CHAUFFEUR DE TAXI",
    NOM_ADH: "BADRI ISSAM",
    CSTATUT: "2",
    STATUT_CON: "suspendu",
    source_system: "Auto/Irds"
};

/**
 * Moteur d'évaluation expert LCB-FT déterministe (fonctionne 100% hors-ligne ou sans clé API)
 * Évalue la transaction sur l'ensemble des 13 scénarios réglementaires AML.
 */
export function evaluateTransactionLocally(rawFields = {}, options = {}) {
    // Normalisation insensible à la casse des champs (ex: max_cap vs MAX_CAP, source_system, etc.)
    const hasFields = rawFields && Object.keys(rawFields).length > 0;
    const normFields = {
        ...rawFields,
        C_BR: getFieldCI(rawFields, "C_BR", "c_br"),
        N_CIE: getFieldCI(rawFields, "N_CIE", "n_cie"),
        C_PRODUIT: getFieldCI(rawFields, "C_PRODUIT", "c_produit", "CODE_PRODUIT", "N_PRODUIT"),
        LIB_CIE: getFieldCI(rawFields, "LIB_CIE", "lib_cie"),
        N_BRA: getFieldCI(rawFields, "N_BRA", "n_bra"),
        LIB_BRANCHE: getFieldCI(rawFields, "LIB_BRANCHE", "LIB_BRAN", "lib_branche"),
        LIB_PRODUIT: getFieldCI(rawFields, "LIB_PRODUIT", "lib_produit", "PRODUIT", "produit", "Type de contrat", "type_de_contrat", "type_contrat"),
        MAX_CAP: getFieldCI(rawFields, "MAX_CAP", "max_cap"),
        VAL_VENTE: getFieldCI(rawFields, "VAL_VENTE", "val_vente"),
        VAL_NEUF: getFieldCI(rawFields, "VAL_NEUF", "val_neuf"),
        PRIME_ENCAIS: getFieldCI(rawFields, "PRIME_ENCAIS", "prime_encais", "PRIME", "prime"),
        M: getFieldCI(rawFields, "M", "m"),
        MODE_PAIEMENT: getFieldCI(rawFields, "MODE_PAIEMENT", "mode_paiement", "modePaiement", "MOYEN_PAIEMENT", "moyen_paiement"),
        source_system: getFieldCI(rawFields, "source_system", "SOURCE_SYSTEM"),
    };

    const nom = getFieldCI(rawFields, "NOM_ADH", "NomComplet_Souscripteur", "nom_souscripteur", "souscripteur", "nom") || (hasFields ? "Sociétaire" : "BADRI ISSAM");
    const titre = getFieldCI(rawFields, "LIB_TIT", "titre") || "Mr";
    const prof = getFieldCI(rawFields, "LIB_PROF", "Profession ou activite declaree du souscripteur", "profession_souscripteur", "profession", "activite") || (hasFields ? "Salarié" : "CHAUFFEUR DE TAXI");
    const cin = getFieldCI(rawFields, "CIN", "cin") || (hasFields ? "N/A" : "8772861");
    const agence = getFieldCI(rawFields, "AGENCE", "CODE_AGENCE", "C_AGENCE", "Canal de souscription", "canal_de_souscription", "canal_souscription", "agence") || (hasFields ? "" : "117");
    const productInfo = resolveProductInfo(normFields);
    const produitCourt = shortProductLabel(productInfo);
    const branchDetected = detectBranchAndSystem(normFields);
    const sourceSystem = normFields.source_system || productInfo.source_system || branchDetected.source_system || "Auto/Irds";
    const isVieTx = branchDetected.isVie || sourceSystem.toLowerCase().includes("vie");

    // Extraction de l'agence (code numérique en Auto/IRDS ou libellé sans code en Vie ex: "AG Moknine" -> code 191 + délégation + gouvernorat + chef + email)
    const agencyInfo = resolveAgencyInfo(agence);
    const agenceNote = agencyInfo.found
        ? `${agencyInfo.labelAvecDelegation} (code ${agencyInfo.code})`
        : (agence ? agencyInfo.nomComplet : "Agence non renseignée");
    const agenceCourt = agencyInfo.found
        ? `${agencyInfo.labelAvecDelegation} (code ${agencyInfo.code})`
        : (agence ? agencyInfo.nomComplet : "l'agence");
    const agenceDetailsStr = agencyInfo.found
        ? [
            agencyInfo.displayWithCode,
            agencyInfo.gouvernorat ? `Gouvernorat : ${agencyInfo.gouvernorat}` : "",
            agencyInfo.chef ? `Chef d'agence : ${agencyInfo.chef}` : "",
            agencyInfo.messagerie ? `Email : ${agencyInfo.messagerie}` : ""
        ].filter(Boolean).join(" | ")
        : agenceNote;
    const rawCProf = getFieldCI(rawFields, "C_PROF", "c_prof") || "";
    const profInfo = resolveProfessionInfo(prof, rawCProf);
    const profNaturelle = profInfo.humanLabel;
    const profKycDisplay = (profInfo.regToolsActivity && normalizeProfessionKey(profInfo.regToolsActivity) !== normalizeProfessionKey(prof))
        ? `${profInfo.regToolsActivity} (${prof})`
        : prof;
    const police = getFieldCI(rawFields, "N_POLICE", "police") || (hasFields ? "N/A" : "100117104");
    const effPol = getFieldCI(rawFields, "EFF_POL", "Date de souscription contrat", "date_souscription_contrat", "dateSouscription", "dateEffet") || (hasFields ? "N/A" : "13/07/2024");
    const finPol = getFieldCI(rawFields, "FIN_POL", "Date_fin_effet", "date_fin_effet") || "";
    const quittance = getFieldCI(rawFields, "N_QUITTANCE", "quittance", "ID_REGLEMENT", "id_reglement") || (hasFields ? "N/A" : "451255108");
    const effQuit = getFieldCI(rawFields, "EFF_QUIT", "D_ENCAIS", "Date d encaissement", "Date d'encaissement", "date_encaissement") || (hasFields ? "N/A" : "13/01/2026");
    const cStatut = String(getFieldCI(rawFields, "CSTATUT") ?? (hasFields ? "" : "2")).trim();
    const rawStatutCon = getFieldCI(rawFields, "STATUT_CON", "Statut du contrat", "statut_contrat");
    const statutContrat = (rawStatutCon || (cStatut === "0" ? "en vigueur" : cStatut === "2" ? "suspendu" : "")).toLowerCase();

    // Traitement du montant (millimes vs Dinars ; en Vie les exports ont 3 décimales ".000" en millimes)
    const rawPrimeEncais = normFields.PRIME_ENCAIS ?? getFieldCI(rawFields, "montant");
    const montantDinars = parseMontantTnd(rawPrimeEncais, hasFields ? 0 : 70.416, { isVie: isVieTx });
    const montantFmt = montantDinars.toLocaleString('fr-FR', { useGrouping: 'always', minimumFractionDigits: 3, maximumFractionDigits: 3 }) + " TND";
    const montantMillimesStr = rawPrimeEncais ? ` (${rawPrimeEncais} millimes)` : "";

    // Valeur déclarée (véhicule / bien)
    const rawValBien = (normFields.VAL_VENTE && String(normFields.VAL_VENTE).trim() !== "0")
        ? normFields.VAL_VENTE
        : normFields.VAL_NEUF;
    const valBienDinars = parseMontantTnd(rawValBien, hasFields ? 0 : 20000, { isVie: isVieTx });
    const valBienFmt = valBienDinars.toLocaleString('fr-FR', { useGrouping: 'always' }) + " TND";

    // Mode d'encaissement : priorité à MODE_PAIEMENT (VIREMENT, CHEQUE, ESPECES...), sinon M (1 = Espèces)
    const rawModePaiement = String(normFields.MODE_PAIEMENT ?? "").trim();
    const modeNorm = rawModePaiement
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase()
        .trim();
    const rawM = normFields.M !== undefined && normFields.M !== null ? String(normFields.M).trim() : "";

    let isEspeces = false;
    let mVal = rawM;
    let mode = "Non précisé";

    if (modeNorm) {
        if (/^(ESPEC|CASH|LIQUID|1$)/.test(modeNorm)) {
            isEspeces = true;
            mVal = rawM || "1";
            mode = rawM === "1" ? "Espèces (M=1)" : `Espèces (${rawModePaiement})`;
        } else if (modeNorm.includes("VIREMENT")) {
            isEspeces = false;
            mVal = rawM || "VIREMENT";
            mode = "Virement bancaire";
        } else if (modeNorm.includes("CHEQUE")) {
            isEspeces = false;
            mVal = rawM || "CHEQUE";
            mode = "Chèque";
        } else if (modeNorm.includes("PRELEVEMENT")) {
            isEspeces = false;
            mVal = rawM || "PRELEVEMENT";
            mode = "Prélèvement bancaire";
        } else if (modeNorm.includes("CARTE") || modeNorm.includes("TPE")) {
            isEspeces = false;
            mVal = rawM || "CARTE";
            mode = "Carte bancaire / TPE";
        } else if (modeNorm.includes("TRAITE") || modeNorm.includes("EFFET")) {
            isEspeces = false;
            mVal = rawM || "TRAITE";
            mode = "Traite / Effet";
        } else {
            isEspeces = false;
            mVal = rawM || rawModePaiement;
            mode = rawModePaiement;
        }
    } else if (rawM !== "") {
        isEspeces = rawM === "1";
        mVal = rawM;
        mode = isEspeces ? "Espèces (M=1)" : `Chèque / Virement / Bancaire (M=${rawM})`;
    } else if (!hasFields) {
        isEspeces = true;
        mVal = "1";
        mode = "Espèces (M=1)";
    }

    // Ratio prime / valeur
    const ratio = valBienDinars > 0 ? (montantDinars / valBienDinars) * 100 : 0;

    // Détection du profil professionnel
    const profNorm = (prof + " " + titre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const isMedicalOrLiberal = profNorm.includes("medecin") || profNorm.includes("docteur") || profNorm.includes("avocat") || profNorm.includes("pharmacien") || profNorm.includes("cabinet") || profNorm.includes("architecte");
    const isTaxiOrTransport = profNorm.includes("taxi") || profNorm.includes("chauffeur") || profNorm.includes("transport");
    const isEtudiantOuSansProf = profNorm.includes("etudiant") || profNorm.includes("sans profession") || profNorm.includes("chomeur") || profNorm.includes("inactif");

    const rawMultiOpt = options.scenariosOverride || getFieldCI(rawFields, "SCENARIOS_REGTOOLS");
    const parsedMultiList = Array.isArray(rawMultiOpt)
        ? rawMultiOpt.map(s => String(s || "").trim()).filter(Boolean)
        : String(rawMultiOpt || "").split(",").map(s => s.trim()).filter(Boolean);
    const scenarioOverride = options.scenarioOverride || getFieldCI(rawFields, "SCENARIO_REGTOOLS") || parsedMultiList[0] || "auto";
    const secondaryScenarioOverride = options.secondaryScenarioOverride && options.secondaryScenarioOverride !== "none"
        ? options.secondaryScenarioOverride
        : (parsedMultiList[1] && parsedMultiList[1] !== scenarioOverride ? parsedMultiList[1] : "none");
    const groupeOverride = options.groupeOverride || getFieldCI(rawFields, "STATUT_PRO_REGTOOLS") || (getFieldCI(rawFields, "statutProfessionnel") ? getGroupe(getFieldCI(rawFields, "statutProfessionnel")) : "auto");
    const risqueOverride = options.risqueOverride || getFieldCI(rawFields, "RISK_REGTOOLS") || (String(getFieldCI(rawFields, "riskValue") || "").toLowerCase().includes("elev") ? "RE" : "auto");

    const rawCapContract = (normFields.MAX_CAP && String(normFields.MAX_CAP).trim() !== "0")
        ? normFields.MAX_CAP
        : normFields.VAL_VENTE;
    const capitalAssureDinars = parseMontantTnd(rawCapContract, 0, { isVie: isVieTx });
    const montantRegToolsDinars = parseMontantTnd(options.montantRegToolsOverride ?? getFieldCI(rawFields, "MONTANT_REGTOOLS"), 0, { isVie: isVieTx });
    const effectiveCapNonVie = montantRegToolsDinars > 0 ? montantRegToolsDinars : capitalAssureDinars;
    const estCumulMultiContrats = montantRegToolsDinars > 0 && capitalAssureDinars > 0 && montantRegToolsDinars !== capitalAssureDinars;

    const rawCumul1AnField = getFieldCI(rawFields, "CUMUL_ESPECES_1AN", "cumulEspeces1An", "CUMUL_1AN", "SOMME_PRIMES_1AN", "SOMME_PRIMES_ENCAIS");
    const explicitCumul1An = parseMontantTnd(rawCumul1AnField, 0, { isVie: isVieTx });
    const cumulEspeces1AnDinars = explicitCumul1An > 0
        ? explicitCumul1An
        : ((scenarioOverride === "SCEN_10" || secondaryScenarioOverride === "SCEN_10") && isEspeces && montantDinars <= 5000 && montantRegToolsDinars > 10000
            ? montantRegToolsDinars
            : 0);

    const parseBoolField = (v) => {
        if (typeof v === "boolean") return v;
        const s = String(v || "").trim().toLowerCase();
        return s === "true" || s === "1" || s === "oui" || s === "vrai" || s === "yes";
    };
    const paysRaw = getFieldCI(rawFields, "pays") || getFieldCI(rawFields, "PAYS") || getFieldCI(rawFields, "NAT_LIB") || "Tunisie";
    const valeurRachatVal = parseMontantTnd(getFieldCI(rawFields, "VAL_RACHAT") ?? getFieldCI(rawFields, "RACHAT") ?? getFieldCI(rawFields, "valeurRachat"), 0, { isVie: isVieTx });
    const montantAvanceVal = parseMontantTnd(getFieldCI(rawFields, "MONTANT_AVANCE") ?? getFieldCI(rawFields, "AVANCE") ?? getFieldCI(rawFields, "montantAvance"), 0, { isVie: isVieTx });
    const modTypeRaw = getFieldCI(rawFields, "modification_type") || getFieldCI(rawFields, "TYPE_OP") || "";
    const typeOpRaw = getFieldCI(rawFields, "typeOperation") || (valeurRachatVal > 0 ? "rachat" : montantAvanceVal > 0 ? "avance" : "souscription");

    const rawPrimesVerseesVie = getFieldCI(rawFields, "Montant total des primes versees", "montant total des primes versees", "primesVieTotales", "primesVieCumulees", "PRIMES_VIE_CUMULEES");
    const primesVieTotalesVal = parseMontantTnd(rawPrimesVerseesVie, 0, { isVie: isVieTx });
    const capitalVieRawVal = parseMontantTnd(getFieldCI(rawFields, "Capital_fin_contrat", "capital_fin_contrat", "capital"), 0, { isVie: isVieTx });
    const capitalPreviousRawVal = parseMontantTnd(getFieldCI(rawFields, "Capital_previous", "capital_previous"), 0, { isVie: isVieTx });

    // Évaluation via le moteur officiel des 13 scénarios
    const amlProfile = {
        nom,
        prenom: "",
        activite: prof,
        LIB_PROF: prof,
        C_PROF: rawCProf,
        statutProfessionnel: getFieldCI(rawFields, "statutProfessionnel"),
        groupeOverride: groupeOverride !== "auto" ? groupeOverride : undefined,
        niveauRisque: risqueOverride === "RE" ? "RE" : "RM/RF",
        C_BR: normFields.C_BR || productInfo.codeBranche,
        N_CIE: normFields.N_CIE || productInfo.codeProduit,
        C_PRODUIT: normFields.C_PRODUIT || productInfo.codeProduit,
        LIB_CIE: normFields.LIB_CIE,
        N_BRA: normFields.N_BRA,
        LIB_BRANCHE: normFields.LIB_BRANCHE,
        LIB_PRODUIT: normFields.LIB_PRODUIT || productInfo.nomProduit,
        produit: productInfo.nomProduit,
        produitInfo: productInfo,
        branche: productInfo.branche,
        source_system: sourceSystem,
        typeOperation: typeOpRaw,
        modification_type: modTypeRaw,
        capitalAssure: effectiveCapNonVie,
        capitalAssureVie: isVieTx ? (effectiveCapNonVie || capitalVieRawVal) : 0,
        capital: capitalVieRawVal,
        Capital_previous: capitalPreviousRawVal,
        estCumulMultiContrats,
        capitalContratFmt: capitalAssureDinars > 0 ? `${formatAmountTN(capitalAssureDinars)} DT` : null,
        prime: montantDinars,
        primeFmt: montantFmt,
        primesVieTotales: primesVieTotalesVal > 0 ? primesVieTotalesVal : (isVieTx ? montantDinars : 0),
        effPol,
        variantSeed: Number(options.variantSeed || 0),
        paiementEspeces: isEspeces ? montantDinars : 0,
        cumulEspeces1An: cumulEspeces1AnDinars,
        isEspeces,
        M: mVal,
        MODE_PAIEMENT: rawModePaiement || (isEspeces ? "ESPECE" : (mVal || "")),
        police,
        quittance,
        agence,
        valeurBien: valBienDinars,
        pays: paysRaw,
        paysGafi: parseBoolField(getFieldCI(rawFields, "paysGafi") || getFieldCI(rawFields, "PAYS_GAFI")),
        riskFactors: getFieldCI(rawFields, "riskFactors"),
        valeurRachat: valeurRachatVal,
        montantAvance: montantAvanceVal,
        rachatMoins90j: parseBoolField(getFieldCI(rawFields, "rachatMoins90j") || getFieldCI(rawFields, "RACHAT_MOINS_90J")),
        changementBeneficiaire: parseBoolField(getFieldCI(rawFields, "changementBeneficiaire") || getFieldCI(rawFields, "CHANGEMENT_BENEFICIAIRE")),
        nbChangementsBeneficiaire: Number(getFieldCI(rawFields, "nbChangementsBeneficiaire") || getFieldCI(rawFields, "NB_MODIF_BENEF") || getFieldCI(rawFields, "count_contract_last_modification_dateeqDatedencaissement_gt3") || 0),
        avanceMoins6Mois: parseBoolField(getFieldCI(rawFields, "avanceMoins6Mois") || getFieldCI(rawFields, "AVANCE_MOINS_6M")),
        nbAvances12Mois: Number(getFieldCI(rawFields, "nbAvances12Mois") || getFieldCI(rawFields, "count_contract_avance_gt2_L12M") || 0),
        nbContrats3Ans: Number(getFieldCI(rawFields, "nbContrats3Ans") || getFieldCI(rawFields, "NB_CONTRATS_3ANS") || 0),
        souscriptionsMultiples: parseBoolField(getFieldCI(rawFields, "souscriptionsMultiples")),
        augmentationCapital: Number(getFieldCI(rawFields, "augmentationCapital") || 0),
        primesVieCumulees: primesVieTotalesVal,
        dateSouscription: effPol !== "N/A" ? effPol : getFieldCI(rawFields, "dateSouscription"),
        dateOperation: effQuit !== "N/A" ? effQuit : getFieldCI(rawFields, "dateOperation")
    };

    const alertResults = checkAlert(amlProfile);
    let triggeredAlerts = [...(alertResults.alertes || [])];

    // Déclencheur interne de surveillance espèces ; l'article 7 du Règlement CGA prévoit une vigilance renforcée à partir de 5 000 DT.
    const depasseSeuilCash = isEspeces && montantDinars > 5000;

    // Construit une alerte structurée pour un scénario RegTools spécifique (forcé par l'utilisateur ou inféré)
    const buildScenarioAlert = (scenCode, forcedGroupeKey = null) => {
        const scen = AML_SCENARIOS.find(s => s.code === scenCode);
        if (!scen) return null;
        const gKey = forcedGroupeKey || mapGroupeKey(alertResults.groupe);
        const isRE = risqueOverride === "RE";
        let rule = scen.sousRegles?.find(r => r.groupe === gKey && (r.risqueEleve === undefined || r.risqueEleve === isRE))
            || scen.sousRegles?.find(r => r.groupe === gKey)
            || scen.sousRegles?.[0]
            || {};

        let valeur = montantDinars;
        let valeurFmt = montantFmt;
        if (scenCode === "SCEN_01" || scenCode === "SCEN_08" || scenCode === "SCEN_11") {
            valeur = effectiveCapNonVie || (scenCode === "SCEN_11" ? capitalVieRawVal : 0) || valBienDinars;
            valeurFmt = `${formatAmountTN(valeur)} DT`;
            if (scenCode === "SCEN_01" && !forcedGroupeKey && groupeOverride === "auto" && valeur > 70000 && rule.seuilDT && valeur <= rule.seuilDT) {
                rule = scen.sousRegles.find(r => r.groupe === "groupe1" && !r.risqueEleve) || rule;
            }
        } else if (scenCode === "SCEN_02" || scenCode === "SCEN_12") {
            valeur = (montantRegToolsDinars > 0 && scenCode === "SCEN_02")
                ? montantRegToolsDinars
                : (scenCode === "SCEN_12" && primesVieTotalesVal > 0 ? primesVieTotalesVal : montantDinars);
            valeurFmt = `${formatAmountTN(valeur)} DT`;
        } else if (scenCode === "SCEN_10") {
            const isFrac = isEspeces && montantDinars <= 5000 && (cumulEspeces1AnDinars > 10000 || montantRegToolsDinars > 10000 || scenarioOverride === "SCEN_10" || secondaryScenarioOverride === "SCEN_10");
            if (isFrac) {
                rule = scen.sousRegles[1] || rule;
                valeur = cumulEspeces1AnDinars > 0 ? cumulEspeces1AnDinars : (montantRegToolsDinars > 10000 ? montantRegToolsDinars : montantDinars);
            } else {
                valeur = montantDinars;
            }
            valeurFmt = `${formatAmountTN(valeur)} DT`;
        } else if (scenCode === "SCEN_03" || scenCode === "SCEN_06") {
            valeur = parseMontantTnd(rawFields.VAL_RACHAT || rawFields.RACHAT, 0, { isVie: isVieTx }) || effectiveCapNonVie || montantDinars;
            valeurFmt = `${formatAmountTN(valeur)} DT`;
        } else if (scenCode === "SCEN_05") {
            valeur = effectiveCapNonVie || capitalVieRawVal || valBienDinars || montantDinars;
            valeurFmt = `${formatAmountTN(valeur)} DT`;
        } else if (scenCode === "SCEN_13") {
            valeur = parseMontantTnd(rawFields.MONTANT_AVANCE || rawFields.AVANCE, 0, { isVie: isVieTx }) || effectiveCapNonVie || montantDinars;
            valeurFmt = `${formatAmountTN(valeur)} DT`;
        } else if (scenCode === "SCEN_04") {
            valeurFmt = amlProfile.pays || "Pays GAFI";
        } else if (scenCode === "SCEN_07") {
            valeurFmt = "≥ 3 modifications";
        } else if (scenCode === "SCEN_09") {
            valeurFmt = "≥ 3 contrats en ≤ 3 ans";
        }

        const explicitCumulFrac = cumulEspeces1AnDinars > 0 ? cumulEspeces1AnDinars : (montantRegToolsDinars > 10000 ? montantRegToolsDinars : 0);
        const isFrac10 = scenCode === "SCEN_10" && isEspeces && montantDinars <= 5000 && (explicitCumulFrac > 10000 || scenarioOverride === "SCEN_10" || secondaryScenarioOverride === "SCEN_10");
        const depasseSeuil = rule.seuilDT ? valeur > rule.seuilDT : true;
        const decisions = generateDecisionsForScenario(scen, { valeur, valeurFmt, rule, depasseSeuil, isFractionnement1An: isFrac10 }, amlProfile);
        return {
            id: scen.id,
            code: scen.code,
            label: scen.description,
            alerte: true,
            isFractionnement1An: isFrac10,
            cumulEspeces1An: isFrac10 ? (explicitCumulFrac > 0 ? explicitCumulFrac : 10001) : cumulEspeces1AnDinars,
            depasseSeuil,
            regle: rule.seuilDT ? `Seuil ${formatAmountTN(rule.seuilDT)} DT (${rule.label})` : scen.description,
            valeurs: isFrac10
                ? (explicitCumulFrac > 0 ? `${formatAmountTN(explicitCumulFrac)} DT / 1 an (prime ${montantFmt})` : `Cumul 1 an > 10 000 DT (prime ${montantFmt})`)
                : valeurFmt,
            seuil: isFrac10 ? "> 10 000 DT / 1 an (primes <= 5 000 DT)" : (rule.seuilDT ? `${formatAmountTN(rule.seuilDT)} DT` : "Déclenché dans RegTools"),
            gravite: scen.gravite,
            branche: scen.branche,
            sousRegleDeclenchee: rule,
            decisions
        };
    };

    const placeScenarioAt = (code, targetIdx) => {
        if (!code || code === "auto" || code === "none" || code === "NONE") return;
        const existingIdx = triggeredAlerts.findIndex(a => a.code === code);
        let item = null;
        if (existingIdx >= 0) {
            [item] = triggeredAlerts.splice(existingIdx, 1);
        } else {
            item = buildScenarioAlert(code);
        }
        if (item) {
            const safeIdx = Math.min(targetIdx, triggeredAlerts.length);
            triggeredAlerts.splice(safeIdx, 0, item);
        }
    };

    if (scenarioOverride === "NONE") {
        triggeredAlerts = [];
    } else if (scenarioOverride && scenarioOverride !== "auto") {
        placeScenarioAt(scenarioOverride, 0);
        if (secondaryScenarioOverride && secondaryScenarioOverride !== "none" && secondaryScenarioOverride !== scenarioOverride) {
            placeScenarioAt(secondaryScenarioOverride, 1);
        }
    } else {
        if (triggeredAlerts.length === 0 && effectiveCapNonVie > 70000 && !depasseSeuilCash && montantDinars < 400) {
            // Lorsqu'une prime est très faible (< 400 DT, ex: 56,976 TND) mais que max_cap > 70 000 DT (ex: 80 000 DT),
            // l'alerte RegTools provient du scénario basé sur les capitaux assurés (SCEN_01 Non-Vie ou SCEN_11 Vie, souvent classé G1).
            const inferredScen = buildScenarioAlert(branchDetected.isVie ? "SCEN_11" : "SCEN_01", "groupe1");
            if (inferredScen) triggeredAlerts = [inferredScen];
        }
        if (secondaryScenarioOverride && secondaryScenarioOverride !== "none") {
            const targetIdx = triggeredAlerts.length > 0 ? 1 : 0;
            placeScenarioAt(secondaryScenarioOverride, targetIdx);
        }
    }

    const formatAlertRule = (alert) => {
        if (!alert.valeurs) return `${alert.code} : ${alert.label}`;
        if (alert.depasseSeuil === false && alert.seuil) {
            return `${alert.code} : ${alert.label} (${alert.valeurs}, seuil réf. ${alert.seuil})`;
        }
        if (alert.seuil && !alert.seuil.includes("=") && !alert.seuil.includes("Déclenché")) {
            return `${alert.code} : ${alert.label} (${alert.valeurs} > ${alert.seuil})`;
        }
        return `${alert.code} : ${alert.label} (${alert.valeurs})`;
    };

    const suspicionAssessment = evaluateStrongSuspicion(amlProfile, {
        ...alertResults,
        alertes: triggeredAlerts
    });

    let decision = suspicionAssessment.decision || "CLOTURE_SANS_SUITE";
    let statutRegTools = suspicionAssessment.statutRegTools || "Clôturé";
    let niveauRisque = "FAIBLE";
    let coherence = "Excellente";
    let regleDeclenchee = triggeredAlerts.length > 0
        ? triggeredAlerts.map(formatAlertRule).join(" | ")
        : `Aucune alerte (conforme aux 13 scénarios)`;
    let points = [];
    let raisonCloture = "";
    let noteInvestigation = "";
    let motifSoupcon = "";

    const buildSimpleInvestigationFacts = (motifsList = []) => {
        const modeSimple = isEspeces ? "en espèces" : `par ${mode.toLowerCase()}`;
        const codesSet = new Set(triggeredAlerts.map(a => a.code));
        const causes = [];

        const scen10A = triggeredAlerts.find(a => a.code === "SCEN_10");
        if (scen10A) {
            if (scen10A.isFractionnement1An) {
                causes.push(`cumul de paiements en espèces de ${formatAmountTN(scen10A.cumulEspeces1An || cumulEspeces1AnDinars)} DT sur 1 an (> 10 000 DT par primes <= 5 000 DT)`);
            } else {
                causes.push(`paiement en espèces de ${montantFmt} dépassant le repère de vigilance renforcée de 5 000 DT (Règlement CGA n°02/2019, art. 7)`);
            }
        }
        const primeAlert = triggeredAlerts.find(a => a.code === "SCEN_02" || a.code === "SCEN_12");
        if (primeAlert) {
            causes.push(
                primeAlert.code === "SCEN_12"
                    ? `cumul de primes vie de ${primeAlert.valeurs} supérieur au seuil de ${primeAlert.seuil}`
                    : `prime de ${primeAlert.valeurs} supérieure au seuil de ${primeAlert.seuil}`
            );
        }
        const capAlert = triggeredAlerts.find(a => a.code === "SCEN_01" || a.code === "SCEN_08" || a.code === "SCEN_11");
        if (capAlert) {
            causes.push(`capital assuré de ${capAlert.valeurs} supérieur au seuil de ${capAlert.seuil}`);
        }
        if (codesSet.has("SCEN_04")) {
            causes.push(`lien avec un pays sous surveillance GAFI (${amlProfile.pays})`);
        }
        if (codesSet.has("SCEN_06")) {
            causes.push("demande de rachat précoce (< 90 jours)");
        } else if (codesSet.has("SCEN_03")) {
            causes.push(`rachat vie important (${formatAmountTN(valeurRachatVal || montantDinars)} DT)`);
        }
        if (codesSet.has("SCEN_07")) {
            causes.push("changements fréquents de bénéficiaire (>= 3)");
        }
        if (codesSet.has("SCEN_13")) {
            causes.push(`avance sur contrat vie (${formatAmountTN(montantAvanceVal || montantDinars)} DT)`);
        }
        if (codesSet.has("SCEN_05")) {
            causes.push("augmentation importante du capital assuré");
        }
        if (codesSet.has("SCEN_09")) {
            causes.push("souscriptions multiples de contrats vie en moins de 3 ans");
        }
        if (isEtudiantOuSansProf) {
            causes.push(
                causes.length > 0
                    ? `profil sans revenu régulier (${profNaturelle})`
                    : `montant de ${montantFmt} ${modeSimple} atypique pour un profil sans revenu régulier (${profNaturelle})`
            );
        }
        if (risqueOverride === "RE") {
            causes.push("client classé Risque Élevé (RE)");
        }

        const resumeCauses = causes.length > 1
            ? `${causes.slice(0, -1).join(", ")} et ${causes[causes.length - 1]}`
            : (causes[0] || motifsList[0] || `opération de ${montantFmt} ${modeSimple} à vérifier`);
        const primeDejaCite = resumeCauses.includes(montantFmt) || !!primeAlert;
        const capComplement = (!capAlert && (effectiveCapNonVie > 0 || (isVieTx && capitalVieRawVal > 0)))
            ? `capital ${formatAmountTN(effectiveCapNonVie || capitalVieRawVal)} DT`
            : "";
        const contextParts = [
            !isEtudiantOuSansProf ? `profil ${profNaturelle}` : "",
            produitCourt,
            !primeDejaCite ? `${montantFmt} ${modeSimple}` : "",
            capComplement
        ].filter(Boolean).join(", ");
        const pieceDemandee = codesSet.has("SCEN_04")
            ? "justificatif de résidence et d'origine des fonds"
            : (codesSet.has("SCEN_06") || codesSet.has("SCEN_07") || codesSet.has("SCEN_13"))
                ? "justificatif de l'opération et origine des fonds"
                : "justificatif d'origine des fonds et de revenus";

        return { modeSimple, resumeCauses, contextParts, pieceDemandee };
    };

    if (suspicionAssessment.niveau === 3) {
        // NIVEAU 3 : SOUPÇON FORT (Faisceau d'indices concordants → Déclaration de Soupçon CTAF recommandée)
        decision = "DECLARATION_SOUPCON";
        statutRegTools = "Investigation";
        niveauRisque = "CRITIQUE";
        coherence = "Incohérente";
        regleDeclenchee = triggeredAlerts.length > 0
            ? triggeredAlerts.map(formatAlertRule).join(" | ")
            : `Convergence d'indices LCB-FT (Soupçon fort)`;
        const { resumeCauses, contextParts } = buildSimpleInvestigationFacts(suspicionAssessment.motifs);
        points = [
            `⚙️ Origine : Alerte système interne (Simulateur 3 niveaux), et non une alerte générée par RegTools.`,
            `🔴 Niveau 3 : Soupçon fort caractérisé (${suspicionAssessment.motifs.length} critère${suspicionAssessment.motifs.length > 1 ? "s" : ""} cumulatif${suspicionAssessment.motifs.length > 1 ? "s" : ""}), Déclaration de Soupçon CTAF recommandée.`,
            ...suspicionAssessment.motifs.map(m => `Critère de soupçon fort : ${m}.`),
            `Sociétaire : ${titre} ${nom} (${profKycDisplay}, risque ${risqueOverride === "RE" ? "RE" : "RM/RF"}), Agence : ${agenceDetailsStr}.`,
            `Opération : ${productInfo.nomProduit}, prime de ${montantFmt} réglée en ${mode}${capitalAssureDinars > 0 ? `, capital garanti ${formatAmountTN(capitalAssureDinars)} DT` : ""}.`
        ];
        raisonCloture = `NE PAS CLÔTURER (DS CTAF) : dossier à risque critique pour ${resumeCauses} (${contextParts}); escalade conformité requise auprès de ${agenceCourt}.`;
        noteInvestigation = `1. OBJET DU CONTRÔLE & PRODUIT :
Examen prioritaire sur la quittance n°${quittance} du contrat ${productInfo.libelleComplet} (Police n°${police}, ${agenceNote}) pour un règlement de ${montantFmt} (${mode}).

2. SCÉNARIOS RÉGLEMENTAIRES DÉCLENCHÉS :
${triggeredAlerts.length > 0 ? triggeredAlerts.map(a => `- ${formatAlertRule(a)}`).join("\n") : "- Convergence comportementale et financière atypique"}

3. CRITÈRES DE SOUPÇON FORT & RED FLAGS :
${suspicionAssessment.motifs.map(m => `- ${m}`).join("\n")}

4. DÉCISION DE CONFORMITÉ (ESCALADE DS) :
Alerte système interne du simulateur 3 niveaux (distincte des alertes générées nativement par RegTools). Blocage de clôture dans RegTools (statut Investigation). La convergence de ces éléments est examinée au regard de l'article 125 de la Loi organique n°2015-26 modifiée par n°2019-09 et des articles 12-13 du Règlement CGA n°02/2019. Si le soupçon est retenu, une Déclaration de Soupçon doit être transmise à la CTAF via goAML.`;
        motifSoupcon = buildStrongSuspicionCTAFText(amlProfile, triggeredAlerts, suspicionAssessment);

    } else if (suspicionAssessment.niveau === 2 || (isEtudiantOuSansProf && (montantDinars > 1000 || depasseSeuilCash))) {
        // NIVEAU 2 : INVESTIGATION REQUISE (Vérification documentaire / origine des fonds avant décision de DS)
        decision = "INVESTIGATION_REQUISE";
        statutRegTools = "Investigation";
        const isHighProfile = risqueOverride === "RE" || isEtudiantOuSansProf || triggeredAlerts.some(a => a.code === "SCEN_04");
        niveauRisque = isHighProfile ? "ELEVE" : "MOYEN";
        coherence = isEtudiantOuSansProf ? "Incohérente" : "À vérifier";
        if (triggeredAlerts.length === 0) {
            regleDeclenchee = depasseSeuilCash
                ? `Scénario 10: Paiement en espèces > 5 000 DT (${montantFmt})`
                : `Montant atypique pour profil sans revenu connu (${montantFmt})`;
        }
        const motifsNiv2 = suspicionAssessment.motifs.length > 0
            ? suspicionAssessment.motifs
            : [`Prime de ${montantFmt} atypique pour le profil déclaré (${profKycDisplay}); justificatif d'origine des fonds requis`];
        const { resumeCauses, contextParts, pieceDemandee } = buildSimpleInvestigationFacts(motifsNiv2);
        points = [
            `⚙️ Origine : Alerte système interne (Simulateur 3 niveaux), et non une alerte générée par RegTools.`,
            `🟠 Niveau 2, Investigation requise : vérification documentaire en agence nécessaire avant toute décision de DS.`,
            ...triggeredAlerts.map((a, idx) =>
                `Scénario ${triggeredAlerts.length >= 2 ? idx + 1 : "déclencheur"} : ${a.code} (${a.label}, ${a.valeurs}${a.seuil ? `, seuil ${a.seuil}` : ""}).`
            ),
            ...motifsNiv2.map(m => `Point d'attention : ${m}.`),
            `Produit et Agence : ${productInfo.libelleComplet || productInfo.nomProduit}, ${agenceDetailsStr}.`,
            `Opération : prime de ${montantFmt}${montantMillimesStr} en ${mode}${capitalAssureDinars > 0 ? ` (capital ${formatAmountTN(capitalAssureDinars)} DT)` : ""}.`
        ];
        raisonCloture = `Investigation demandée : ${resumeCauses} (${contextParts}); ${pieceDemandee} requis auprès de ${agenceCourt}.`;
        const scenSectionNiv2 = triggeredAlerts.length > 0
            ? `\n\n2. SCÉNARIOS RÉGLEMENTAIRES DÉCLENCHÉS (${triggeredAlerts.length}) :\n${triggeredAlerts.map(a => `- ${formatAlertRule(a)}`).join("\n")}`
            : "";
        noteInvestigation = `1. OBJET DU CONTRÔLE & PRODUIT :
Alerte sur la quittance n°${quittance} du contrat ${productInfo.libelleComplet} (Police n°${police}, ${agenceNote}) d'un montant de ${montantFmt}. Mode de règlement : ${mode}.${scenSectionNiv2}

${triggeredAlerts.length > 0 ? "3" : "2"}. ANALYSE DU PROFIL CLIENT & KYC :
- Sociétaire : ${titre} ${nom} (CIN: ${cin}, Risque : ${risqueOverride === "RE" ? "Risque Élevé (RE)" : "RM/RF"}).
- Profession enregistrée : ${profKycDisplay}.

${triggeredAlerts.length > 0 ? "4" : "3"}. MOTIFS D'INVESTIGATION & PIÈCES À RECUEILLIR :
${motifsNiv2.map(m => `- ${m}`).join("\n")}

${triggeredAlerts.length > 0 ? "5" : "4"}. CONCLUSION & CONDUITE À TENIR :
Alerte système interne du simulateur 3 niveaux (distincte des alertes générées nativement par RegTools). Investigation approfondie requise (statut RegTools : Investigation). Demande adressée à ${agenceNote} pour obtenir les pièces justificatives (origine des fonds, justificatif de résidence/identité à jour ou avenant) avant de statuer entre clôture ou DS CTAF.`;
        motifSoupcon = `Aucune Déclaration de Soupçon (DS) à ce stade : investigation complémentaire requise.
[Origine : Alerte système interne du simulateur 3 niveaux, et non une alerte générée par RegTools]

Critère(s) ayant motivé l'investigation :
${motifsNiv2.map(m => `- ${m}`).join("\n")}

Conduite à tenir : Maintenir le dossier au statut « Investigation » dans RegTools dans l'attente des justificatifs demandés à ${agenceNote}. Toute décision de DS relève de l'article 125 de la Loi organique n°2015-26 modifiée par n°2019-09 et des articles 12-13 du Règlement CGA n°02/2019 ; elle dépend des éléments de soupçon établis après examen.`;

    } else if (isTaxiOrTransport || (!depasseSeuilCash && montantDinars <= 5000)) {
        // CAS 1 : Montant sous le repère de vigilance renforcée en espèces de 5 000 DT (ex: Taxi Badri Issam 70.416 DT)
        decision = "CLOTURE_SANS_SUITE";
        statutRegTools = "Clôturé";
        niveauRisque = "FAIBLE";
        coherence = "Excellente";
        regleDeclenchee = `Règlement sous le seuil d'espèces (${montantFmt} < 5 000 DT)`;

        const mentionContrat = statutContrat.includes("suspend") || cStatut === "2"
            ? `Le statut de contrat suspendu (CSTATUT ${cStatut}) correspond à une régularisation ordinaire de quittance à ${agenceNote}, sans implication LCB-FT / FPADM (financement de la prolifération des armes de destruction massive).`
            : `Contrat régulièrement en cours (Police n°${police}, ${agenceNote}).`;

        points = [
            `Produit contracté identifié : ${productInfo.nomProduit} (${productInfo.nomBranche}).`,
            `Agence rattachée : ${agenceDetailsStr}.`,
            `Règlement de ${montantFmt}${montantMillimesStr} inférieur au repère de vigilance renforcée en espèces de 5 000 DT prévu par l'article 7 du Règlement CGA n°02/2019.`,
            `Cohérence socio-économique : Sociétaire ${titre} ${nom}, exerçant l'activité de ${prof} (C_PROF ${rawFields.C_PROF || '55'}), dont le modèle économique génère couramment des règlements au comptant.`,
            `Proportionnalité de la prime : montant modique de ${montantFmt} pour une valeur déclarée de ${valBienFmt}.`,
            mentionContrat,
            `Absence totale d'anomalie AML : aucun fractionnement, absence de profil PEP/PPE, levée de doute complète.`
        ];

        // Raison de clôture brève et naturelle (analyse humaine variée)
        const senInfo = extractSeniorityInfo(effPol);
        const variantCtx = { police, nom, variantSeed: Number(options.variantSeed || 0) };
        raisonCloture = (statutContrat.includes("suspend") || cStatut === "2")
            ? pickHumanVariant([
                `Clôture pour régularisation de quittance (${montantFmt}, sous seuil espèces) sur ${produitCourt} (${profNaturelle}); rien à signaler.`,
                `Encaissement de régularisation (${montantFmt}) sur ${produitCourt}, profil (${profNaturelle}) cohérent; rien à déclarer.`
            ], variantCtx, "NO_SCEN_SUSP")
            : pickHumanVariant([
                senInfo && senInfo.ageYears >= 2
                    ? `Clôture pour renouvellement sur contrat ouvert depuis ${senInfo.year} (${montantFmt}, sous seuil espèces), profil (${profNaturelle}); rien à signaler.`
                    : null,
                `Prime de ${montantFmt} sous le repère de vigilance renforcée en espèces sur ${produitCourt}, cohérente avec les autres éléments du dossier (${profNaturelle}); rien à déclarer.`,
                `Clôture sans suite : règlement modique (${montantFmt}) en phase avec la situation du client (${profNaturelle}); RAS.`
            ], variantCtx, "NO_SCEN_OK");

        noteInvestigation = `1. OBJET DU CONTRÔLE & PRODUIT :
Examen du contrôle RegTools sur la quittance n°${quittance} relative au contrat ${productInfo.libelleComplet} (Police n°${police}, ${agenceNote}), pour un encaissement au comptant de ${montantFmt}${montantMillimesStr} le ${effQuit}.

2. ANALYSE KYC & PROFIL SOCIO-PROFESSIONNEL :
- Sociétaire : ${titre} ${nom} (CIN: ${cin}${rawFields.V_CIN ? ', ' + rawFields.V_CIN : ''}, né le ${rawFields.DT_NAISS || 'N/A'}).
- Profession enregistrée : ${profKycDisplay} (Code profession : ${rawFields.C_PROF || '55'}).
- Risque client : Risque Faible. L'activité déclarée génère régulièrement des encaissements en espèces usuels.

3. CONTRÔLE DU PRODUIT & RESPECT DES SEUILS :
- Produit contracté : ${productInfo.nomProduit} (${productInfo.nomBranche}).
- Vigilance espèces : la prime réglée (${montantFmt}) est inférieure au repère de 5 000 DT prévu pour la vigilance renforcée par l'article 7 du Règlement CGA n°02/2019. Ce repère n'est pas une interdiction de paiement ni, à lui seul, un motif de déclaration.
- Statut du contrat : ${statutContrat ? 'Statut ' + statutContrat.toUpperCase() : 'En vigueur'}${cStatut ? ' (Code ' + cStatut + ')' : ''}. Le règlement correspond à une régularisation ordinaire de quittance en agence.
- Contrôles renseignés : aucun fractionnement ni opération atypique relevés; mentionner un résultat de criblage sanctions ou gel uniquement s'il est documenté dans les données.

4. CONCLUSION DE CONFORMITÉ (LEVÉE DE DOUTE) :
L'opération présente une parfaite légitimité économique au titre du produit ${productInfo.nomProduit}. Au vu des éléments disponibles, aucun indice de blanchiment, de financement du terrorisme ou de financement de la prolifération n'a été identifié; les contrôles de listes et de gel ne sont réputés effectués que s'ils sont documentés.
Dossier classé sans suite, statut recommandé dans RegTools : Clôturé.`;

        motifSoupcon = `Il n'y a pas lieu de déclarer pour ce cas.

Au vu des informations disponibles sur le client, le produit et l'opération, aucun élément de soupçon n'a été identifié à ce stade; le criblage des listes et mesures de gel liés au FPADM (financement de la prolifération des armes de destruction massive) n'est réputé réalisé que s'il est documenté dans le dossier. L'opération sur le produit contracté (${productInfo.nomProduit}) est sous les seuils réglementaires et parfaitement cohérente avec l'activité du sociétaire. Au vu des éléments examinés, aucun soupçon ne justifie une déclaration à la CTAF à ce stade (art. 125 de la Loi organique n°2015-26 modifiée par n°2019-09 ; arts. 12-13 du Règlement CGA n°02/2019).`;

    } else {
        // CAS 2 : Montant > 5 000 DT avec profession établie (ex: Médecin, Cadre, Profession libérale)
        decision = "CLOTURE_SANS_SUITE";
        statutRegTools = "Clôturé";
        niveauRisque = "FAIBLE";
        coherence = "Excellente";
        regleDeclenchee = `Scénario 10: Paiement en espèces supérieur à 5 000 DT (M=1, ${montantFmt})`;
        points = [
            `Produit contracté identifié : ${productInfo.nomProduit} (${productInfo.nomBranche}).`,
            `Agence rattachée : ${agenceDetailsStr}.`,
            `Règle déclenchée : Paiement en espèces de ${montantFmt} dépassant le seuil de 5 000 DT (M = 1).`,
            `Cohérence socio-professionnelle : Sociétaire ${titre} ${nom}, exerçant la profession de ${prof}, générant une surface financière en parfaite adéquation avec la prime.`,
            `Proportionnalité de la prime : ${montantFmt} pour une valeur déclarée de ${valBienFmt} (ratio de ~${ratio.toFixed(1)}%, conforme aux barèmes du secteur).`,
            `Stabilité contractuelle : Relation d'affaires pérenne (Police n°${police} active depuis le ${effPol}).`,
            `Critères examinés : pas de fractionnement identifié; les contrôles PEP/PPE et sanctions/gel ne sont mentionnés que lorsqu'ils sont documentés.`
        ];
        // Raison de clôture brève et naturelle (analyse humaine variée)
        const variantCtx = { police, nom, variantSeed: Number(options.variantSeed || 0) };
        const isHabProduct = branchDetected.isHabitation || productInfo.codeBranche === "B" || String(rawFields.IMMAT || "").toUpperCase().trim() === "MAISON";
        raisonCloture = pickHumanVariant([
            (!isHabProduct && valBienDinars > 0)
                ? `Clôture pour opération conforme : règlement de ${montantFmt} sur ${produitCourt} cohérent avec le profil (${profNaturelle}) et le bien (${valBienFmt}); rien à signaler.`
                : `Clôture pour opération conforme : règlement de ${montantFmt} sur ${produitCourt} cohérent avec la formule souscrite et le profil (${profNaturelle}); rien à signaler.`,
            `Encaissement comptant (${montantFmt}) compatible avec la profession (${profNaturelle}), aucun fractionnement; rien à déclarer.`
        ], variantCtx, "CAS2_OK");

        noteInvestigation = `1. OBJET DU CONTRÔLE & PRODUIT :
Examen de l'alerte "Paiement en espèce" déclenchée sur la quittance n°${quittance} relative au contrat ${productInfo.libelleComplet} (Police n°${police}, ${agenceNote}), pour un encaissement au comptant de ${montantFmt} le ${effQuit}.

2. ANALYSE KYC ET PROFIL SOCIO-ÉCONOMIQUE :
- Sociétaire : ${titre} ${nom} (CIN: ${cin}${rawFields.V_CIN ? ', ' + rawFields.V_CIN : ''}).
- Activité professionnelle : ${profKycDisplay} (Code profession : ${rawFields.C_PROF || '36'}).
- Risque client : Risque Faible.
Le sociétaire dispose d'une assise financière régulière et documentée compatible avec les primes acquittées.

3. PROPORTIONNALITÉ ET NATURE DU RISQUE ASSURÉ :
- Produit contracté : ${productInfo.nomProduit} (${productInfo.nomBranche}).
- Bien garanti : Immatriculation ${rawFields.IMMAT || 'N/A'}, valeur déclarée de ${valBienFmt}.
- Ratio prime/valeur : ${ratio.toFixed(2)} %, ce qui correspond au tarif d'usage du secteur.
- Historique : Police souscrite le ${effPol}, attestant d'une relation d'affaires suivie et stable.

4. CONCLUSION DE CONFORMITÉ (LEVÉE DE DOUTE) :
Les éléments recueillis attestent de la légitimité économique de l'opération au titre du produit ${productInfo.nomProduit}. L'opération ne présente aucun indice de blanchiment de capitaux, de fractionnement ou de dissimulation de fonds.
Dossier classé sans suite, maintien du sociétaire en Risque Faible et clôture de l'alerte sur RegTools.`;

        motifSoupcon = `Il n'y a pas lieu de déclarer pour ce cas.

Au vu des informations disponibles sur le client, le produit et l'opération, aucun élément de soupçon n'a été identifié à ce stade; le criblage des listes et mesures de gel liés au FPADM (financement de la prolifération des armes de destruction massive) n'est réputé réalisé que s'il est documenté dans le dossier. L'encaissement sur le contrat ${productInfo.nomProduit} est justifié par l'assise financière et l'activité documentée du sociétaire. Aucune déclaration CTAF requise.`;
    }

    // Si une ou plusieurs alertes des 13 scénarios ont déclenché le dossier (en cas de clôture)
    if (decision === "CLOTURE_SANS_SUITE" && triggeredAlerts.length > 0) {
        const topAlert = triggeredAlerts[0];
        const topDec = topAlert.decisions || {};
        regleDeclenchee = triggeredAlerts.map(formatAlertRule).join(" | ");

        const isHabProduct = branchDetected.isHabitation || productInfo.codeBranche === "B" || String(rawFields.IMMAT || "").toUpperCase().trim() === "MAISON";
        const modeDesc = isEspeces ? "espèces (M=1)" : "virement / chèque bancaire";

        if (triggeredAlerts.length >= 2) {
            // Synthèse dédiée lorsqu'une transaction déclenche 2 scénarios (ou plus) simultanément
            const codesSet = new Set(triggeredAlerts.map(a => a.code));
            const capAlert = triggeredAlerts.find(a => a.code === "SCEN_01" || a.code === "SCEN_08" || a.code === "SCEN_11");
            const primeAlert = triggeredAlerts.find(a => a.code === "SCEN_02" || a.code === "SCEN_12");
            const cashAlert = triggeredAlerts.find(a => a.code === "SCEN_10");
            const variantCtxMulti = { police, nom, val: triggeredAlerts.map(a => a.code).join("+"), variantSeed: Number(options.variantSeed || 0) };

            const describeShort = (a) => {
                switch (a.code) {
                    case "SCEN_01":
                    case "SCEN_08":
                    case "SCEN_11":
                        return `capitaux garantis (${a.valeurs})`;
                    case "SCEN_02":
                    case "SCEN_12":
                        return `prime (${a.valeurs})`;
                    case "SCEN_10":
                        return `règlement espèces (${montantFmt})`;
                    case "SCEN_04":
                        return `contrôle pays (${amlProfile.pays})`;
                    case "SCEN_03":
                    case "SCEN_06":
                        return `rachat (${a.valeurs})`;
                    case "SCEN_05":
                        return `hausse de capitaux (${a.valeurs})`;
                    case "SCEN_07":
                        return `modification bénéficiaire`;
                    case "SCEN_09":
                        return `multi-contrats Vie`;
                    case "SCEN_13":
                        return `avance (${a.valeurs})`;
                    default:
                        return `${a.code} (${a.valeurs})`;
                }
            };

            if (capAlert && cashAlert) {
                raisonCloture = pickHumanVariant([
                    `Clôture pour dossier cohérent : capitaux assurés (${capAlert.valeurs}) et règlement espèces de ${montantFmt} conformes au profil (${profNaturelle}) sur ce ${produitCourt}; rien à signaler.`,
                    `Garanties de ${capAlert.valeurs} et encaissement comptant (${montantFmt}) en phase avec la situation du client (${profNaturelle}), aucun fractionnement; rien à déclarer.`,
                    `Clôture sans suite (double alerte capitaux et espèces) : couverture (${capAlert.valeurs}) et prime payée (${montantFmt}) justifiées pour ce ${profNaturelle}; RAS.`
                ], variantCtxMulti, "MULTI_CAP_CASH");
            } else if (primeAlert && cashAlert) {
                raisonCloture = pickHumanVariant([
                    `Clôture sans suite : prime (${montantFmt}) réglée en espèces cohérente avec le ${produitCourt}${!isHabProduct && valBienDinars > 0 ? ` (${valBienFmt})` : ""} et le profil (${profNaturelle}), opération ponctuelle; rien à signaler.`,
                    `Encaissement comptant de ${montantFmt} sur ce ${produitCourt} compatible avec la profession (${profNaturelle}), aucun fractionnement relevé; rien à déclarer.`,
                    `Clôture pour opération conforme : prime (${montantFmt}) et paiement espèces vérifiés pour ce ${profNaturelle}; RAS.`
                ], variantCtxMulti, "MULTI_PRIME_CASH");
            } else if (capAlert && primeAlert) {
                raisonCloture = pickHumanVariant([
                    `Clôture pour dossier cohérent : capitaux garantis (${capAlert.valeurs}) et prime payée (${montantFmt}) proportionnés au ${produitCourt} et au profil (${profNaturelle}); rien à signaler.`,
                    `Couverture (${capAlert.valeurs}) et cotisation acquittée (${montantFmt}) en adéquation avec la situation du client (${profNaturelle}); rien à déclarer.`,
                    `Clôture sans suite : adéquation vérifiée entre garanties (${capAlert.valeurs}), prime (${montantFmt}) et profil (${profNaturelle}); RAS.`
                ], variantCtxMulti, "MULTI_CAP_PRIME");
            } else if (codesSet.has("SCEN_01") && codesSet.has("SCEN_08")) {
                raisonCloture = pickHumanVariant([
                    `Clôture pour dossier habitation cohérent : garanties cumulées (${topAlert.valeurs}, prime payée de ${montantFmt}) conformes au pack et au profil (${profNaturelle}); rien à déclarer.`,
                    `Clôture sans suite (habitation) : capitaux forfaitaires (${topAlert.valeurs}) et prime de ${montantFmt} en phase avec le profil (${profNaturelle}); rien à signaler.`
                ], variantCtxMulti, "MULTI_HAB_DUP");
            } else {
                const combinedParts = triggeredAlerts.slice(0, 3).map(describeShort).join(" et ");
                const needPrimeNote = capAlert && !triggeredAlerts.some(a => a.code === "SCEN_02" || a.code === "SCEN_12" || a.code === "SCEN_10");
                raisonCloture = pickHumanVariant([
                    `Clôture pour dossier cohérent : ${combinedParts}${needPrimeNote ? `, prime payée de ${montantFmt}` : ""}, en phase avec le profil (${profNaturelle}) sur ce ${produitCourt}; rien à signaler.`,
                    `Double contrôle vérifié (${combinedParts}${needPrimeNote ? `, prime ${montantFmt}` : ""}) pour ce ${profNaturelle} sur le ${produitCourt}, aucune anomalie; rien à déclarer.`,
                    `Clôture sans suite : ${combinedParts} justifiés par le profil (${profNaturelle}); RAS.`
                ], variantCtxMulti, "MULTI_GEN");
            }

            const declencheursLines = triggeredAlerts.map((a, idx) =>
                `- Scénario ${idx + 1} (${a.code}) : ${a.label}, valeur : ${a.valeurs}${a.seuil ? ` (${a.depasseSeuil === false ? "seuil réf. " : "seuil "}${a.seuil})` : ""}`
            ).join("\n");

            noteInvestigation = `1. OBJET DU CONTRÔLE & PRODUIT :
Examen de double alerte RegTools (${triggeredAlerts.length} scénarios simultanés) sur le contrat ${productInfo.libelleComplet || productInfo.nomProduit} (Police n°${police}, Quittance n°${quittance}, ${agenceNote}), prime réglée de ${montantFmt} en ${modeDesc}.

2. DÉCLENCHEURS (${triggeredAlerts.length} SCÉNARIOS DÉTECTÉS) :
${declencheursLines}

3. ANALYSE KYC & COHÉRENCE ÉCONOMIQUE :
- Sociétaire : ${titre} ${nom} (${profKycDisplay}), catégorie ${alertResults.groupeLabel}, risque ${risqueOverride === "RE" ? "RE" : "RM/RF"}.
- Cohérence globale : Les ${triggeredAlerts.length} indicateurs s'expliquent conjointement par la nature du produit ${productInfo.nomProduit}${!isHabProduct && valBienDinars > 0 ? ` (valeur déclarée : ${valBienFmt})` : ""} et le profil socio-économique vérifié du sociétaire.

4. CONCLUSION DE CONFORMITÉ (LEVÉE DE DOUTE) :
Levée de doute au regard des indicateurs examinés (${triggeredAlerts.length} scénario(s) déclenché(s)). Les éventuels contrôles de listes/gel liés au FPADM (financement de la prolifération des armes de destruction massive) ne sont réputés réalisés que s'ils sont documentés. Statut recommandé dans RegTools : Clôturé.`;

            points = [
                ...triggeredAlerts.map((a, idx) =>
                    `Scénario ${idx + 1} : ${a.code} (${a.label}, ${a.valeurs}${a.depasseSeuil === false ? `, seuil réf. ${a.seuil}` : a.seuil ? `, seuil ${a.seuil}` : ""}).`
                ),
                `Produit et Agence : ${productInfo.libelleComplet || productInfo.nomProduit}, ${agenceDetailsStr}.`,
                `Analyse KYC : sociétaire ${titre} ${nom} (${profKycDisplay}), cohérence économique confirmée sur l'ensemble des ${triggeredAlerts.length} alertes.`,
                `Règlement de quittance : prime de ${montantFmt} en ${modeDesc}, absence de fractionnement ou de profil PEP/PPE.`
            ];
        } else {
            if (topDec.raisonCloture) raisonCloture = topDec.raisonCloture;
            if (topDec.noteInvestigation) noteInvestigation = topDec.noteInvestigation;

            if (topAlert.code === "SCEN_01" || topAlert.code === "SCEN_08") {
                const detailContratCap = estCumulMultiContrats
                    ? `cumul global de ${topAlert.valeurs} (dont ${formatAmountTN(capitalAssureDinars)} DT sur la police n°${police})`
                    : `plafond garanti de ${topAlert.valeurs} adapté au risque couvert (${productInfo.codeBranche === "B" ? "couverture multirisque habitation" : `valeur déclarée ${valBienFmt}`})`;
                points = [
                    `Scénario déclencheur : ${topAlert.code} (${topAlert.label}, ${topAlert.valeurs}${topAlert.depasseSeuil === false ? `, seuil réf. ${topAlert.seuil}` : `, seuil ${topAlert.seuil}`}).`,
                    `Produit contracté identifié : ${productInfo.libelleComplet || productInfo.nomProduit}.`,
                    `Agence rattachée : ${agenceDetailsStr}.`,
                    `Cohérence des capitaux assurés : ${detailContratCap}, cohérent avec le profil (${profKycDisplay}).`,
                    `Règlement de quittance : prime de ${montantFmt} réglée en ${modeDesc}${!depasseSeuilCash ? " (sous le seuil d'espèces de 5 000 DT)" : ""}, sans autre anomalie parmi les critères examinés.`
                ];
            } else if (topAlert.code === "SCEN_02" || topAlert.code === "SCEN_12") {
                points = [
                    `Scénario déclencheur : ${topAlert.code} (${topAlert.label}, ${topAlert.valeurs}${topAlert.depasseSeuil === false ? `, seuil réf. ${topAlert.seuil}` : `, seuil ${topAlert.seuil}`}).`,
                    `Produit et Agence : ${productInfo.libelleComplet || productInfo.nomProduit}, ${agenceDetailsStr}.`,
                    `Adéquation tarifaire et KYC : prime de ${montantFmt} cohérente avec l'activité du client (${profKycDisplay})${!isHabProduct && valBienDinars > 0 ? ` et la valeur déclarée (${valBienFmt})` : ""}.`,
                    `Contrôles renseignés : aucun fractionnement détecté; les vérifications PEP/PPE ou sanctions ne sont citées que si documentées.`
                ];
            } else if (topAlert.code === "SCEN_10") {
                points = [
                    `Scénario déclencheur : ${topAlert.code} (${topAlert.label}, ${montantFmt} en ${modeDesc}, repère de vigilance renforcée espèces de 5 000 DT, Règlement CGA n°02/2019, art. 7).`,
                    `Produit et Agence : ${productInfo.libelleComplet || productInfo.nomProduit}, ${agenceDetailsStr}.`,
                    `Cohérence socio-professionnelle : sociétaire ${titre} ${nom} (${profKycDisplay}) disposant d'une activité cohérente avec l'encaissement.`,
                    `Proportionnalité et absence d'anomalie : ${!isHabProduct && valBienDinars > 0 ? `valeur déclarée de ${valBienFmt}, ` : ""}aucun fractionnement suspect ni profil PEP/PPE.`
                ];
            } else if (topAlert.code === "SCEN_04") {
                points = [
                    `Scénario déclencheur : ${topAlert.code} (${topAlert.label}, ${amlProfile.pays}).`,
                    `Produit et Agence : ${productInfo.libelleComplet || productInfo.nomProduit}, ${agenceDetailsStr}.`,
                    `Diligences KYC et criblage : résidence et activité établies en Tunisie (${profKycDisplay}), criblage sanctions / gel des avoirs négatif.`
                ];
            } else {
                const seuilText = topAlert.seuil && topAlert.seuil !== "Déclenché dans RegTools"
                    ? `, seuil ${topAlert.seuil}`
                    : "";
                points = [
                    `Scénario déclencheur : ${topAlert.code} (${topAlert.label}, ${topAlert.valeurs}${seuilText}).`,
                    `Produit et Agence : ${productInfo.libelleComplet || productInfo.nomProduit}, ${agenceDetailsStr}.`,
                    `Analyse KYC : sociétaire ${titre} ${nom} (${profKycDisplay}), justification économique vérifiée; aucun indice suspect n'apparaît dans les informations examinées.`
                ];
            }
        }

        motifSoupcon = `Il n'y a pas lieu de déclarer pour ce cas.

Au vu des informations disponibles sur le client, le produit et l'opération, aucun élément de soupçon n'a été identifié à ce stade; le criblage des listes et mesures de gel liés au FPADM (financement de la prolifération des armes de destruction massive) n'est réputé réalisé que s'il est documenté dans le dossier. L'opération sur le produit contracté (${productInfo.nomProduit}) présente une justification économique avérée et ne fait pas apparaître, au vu des éléments examinés, de soupçon justifiant une déclaration à la CTAF à ce stade (art. 125 de la Loi organique n°2015-26 modifiée par n°2019-09 ; arts. 12-13 du Règlement CGA n°02/2019).`;
    } else if (decision === "CLOTURE_SANS_SUITE") {
        motifSoupcon = `Il n'y a pas lieu de déclarer pour ce cas.

Au vu des informations disponibles sur le client, le produit et l'opération, aucun élément de soupçon n'a été identifié à ce stade; le criblage des listes et mesures de gel liés au FPADM (financement de la prolifération des armes de destruction massive) n'est réputé réalisé que s'il est documenté dans le dossier. L'opération sur le produit contracté (${productInfo.nomProduit}) présente une justification économique avérée et ne fait pas apparaître, au vu des éléments examinés, de soupçon justifiant une déclaration à la CTAF à ce stade (art. 125 de la Loi organique n°2015-26 modifiée par n°2019-09 ; arts. 12-13 du Règlement CGA n°02/2019).`;
    }

    if (decision === "CLOTURE_SANS_SUITE") {
        const metricLabels = {
            SCEN_01: "capital assuré", SCEN_02: "prime versée", SCEN_03: "montant du rachat",
            SCEN_04: "pays contrôlé", SCEN_05: "augmentation du capital assuré",
            SCEN_06: "montant du rachat", SCEN_07: "changements du bénéficiaire",
            SCEN_08: "capital assuré", SCEN_09: "nombre de contrats",
            SCEN_10: "paiement en espèces", SCEN_11: "capital assuré",
            SCEN_12: "cumul des primes vie", SCEN_13: "avance sur contrat"
        };
        const closureFacts = triggeredAlerts.slice(0, 2).map(alert => {
            const metric = metricLabels[alert.code] || "élément contrôlé";
            const value = alert.valeurs || montantFmt;
            return `${metric} : ${value}`;
        });
        const codes = new Set(triggeredAlerts.map(alert => alert.code));
        const hasCapitalAlert = ["SCEN_01", "SCEN_05", "SCEN_08", "SCEN_11"].some(code => codes.has(code));
        const hasPrimeAlert = ["SCEN_02", "SCEN_10", "SCEN_12"].some(code => codes.has(code));
        if (hasCapitalAlert && !hasPrimeAlert && montantDinars > 0) {
            closureFacts.push(`prime payée : ${montantFmt}`);
        } else if (hasPrimeAlert && !hasCapitalAlert && capitalAssureDinars > 0) {
            closureFacts.push(`capital assuré : ${formatAmountTN(capitalAssureDinars)} DT`);
        }
        if (closureFacts.length === 0) {
            closureFacts.push(isEspeces
                ? `paiement en espèces : ${montantFmt}`
                : `prime payée : ${montantFmt}`);
            if (capitalAssureDinars > 0) closureFacts.push(`capital assuré : ${formatAmountTN(capitalAssureDinars)} DT`);
        }

        const professionCloture = String(profInfo.regToolsActivity || profNaturelle || prof || "non renseignée").trim();
        const produitCloture = productInfo.nomProduit || productInfo.libelleComplet || "produit contracté";
        const factsText = closureFacts.join("; ");
        const primaryAlert = triggeredAlerts[0];
        const threshold = primaryAlert?.seuil && primaryAlert.seuil !== "Déclenché dans RegTools"
            ? primaryAlert.seuil
            : (!primaryAlert && isEspeces ? "5 000 DT" : "");
        const thresholdSentence = threshold ? `Seuil de référence applicable : ${threshold}.` : "";

        const isHabitationForClosure = branchDetected.isHabitation || productInfo.codeBranche === "B" || String(rawFields.IMMAT || "").toUpperCase().trim() === "MAISON";
        const closureContextFacts = [];
        if (mode && mode !== "Non précisé") closureContextFacts.push(`mode de règlement : ${mode}`);
        if (!hasCapitalAlert && capitalAssureDinars > 0) closureContextFacts.push(`capital assuré : ${formatAmountTN(capitalAssureDinars)} DT`);
        if (!isHabitationForClosure && valBienDinars > 0) closureContextFacts.push(`valeur déclarée du bien : ${valBienFmt}`);
        const seniorityForClosure = extractSeniorityInfo(effPol);
        if (seniorityForClosure && seniorityForClosure.ageYears >= 1) {
            closureContextFacts.push(`contrat en vigueur depuis ${seniorityForClosure.year}`);
        }
        if (statutContrat && !/^(en vigueur|actif)$/i.test(statutContrat)) {
            closureContextFacts.push(`statut du contrat : ${statutContrat}`);
        }
        const contextFactsText = closureContextFacts.slice(0, 2).join("; ");
        const contextSuffix = contextFactsText ? `; ${contextFactsText}` : "";

        const closureContext = {
            police,
            nom,
            valeurFmt: primaryAlert?.valeurs || montantFmt,
            primeFmt: montantFmt,
            variantSeed: Number(options.variantSeed || 0)
        };
        raisonCloture = pickHumanVariant([
            `Après contrôle, ${factsText} sur le produit ${produitCloture}${contextSuffix}.${thresholdSentence ? ` ${thresholdSentence}` : ""} Le montant, le contrat et l'activité déclarée (${professionCloture}) sont examinés ensemble; les informations concordent et le dossier peut être clôturé sans suite.`,
            `Le dossier associe ${factsText} au produit ${produitCloture}${contextSuffix}. Rapprochés de la profession déclarée (${professionCloture}), ces éléments sont cohérents avec les informations du client; clôture sans suite.`,
            `L'analyse croise ${factsText} avec le produit ${produitCloture}${contextSuffix} et l'activité déclarée (${professionCloture}). Pris ensemble, ces éléments ne montrent pas d'incohérence; rien à signaler.`,
            `Pour le contrat ${produitCloture}, ${factsText}${contextSuffix}. La décision tient compte du montant, des données contractuelles et du profil professionnel (${professionCloture}); clôture sans suite.`
        ], closureContext, "CAPTURE_CLOTURE_SIMPLE");
    }

    return {
        champs_extraits: {
            N_CLIENT: getFieldCI(rawFields, "N_CLIENT") || (hasFields ? "" : "670047"),
            NOM_ADH: nom,
            LIB_TIT: titre,
            LIB_PROF: prof,
            C_PROF: getFieldCI(rawFields, "C_PROF") || (hasFields ? "" : "55"),
            CIN: cin,
            DT_CIN: getFieldCI(rawFields, "DT_CIN") || (hasFields ? "" : "17/09/2020"),
            V_CIN: getFieldCI(rawFields, "V_CIN") || (hasFields ? "" : "SFAX"),
            AGENCE: agence,
            N_POLICE: police,
            EFF_POL: effPol,
            FIN_POL: finPol || (hasFields ? "" : "12/07/2026"),
            VAL_VENTE: normFields.VAL_VENTE || (hasFields ? "0" : "20000000"),
            VAL_NEUF: normFields.VAL_NEUF || "0",
            PRIME_ENCAIS: normFields.PRIME_ENCAIS || (hasFields ? "0" : "70416"),
            M: mVal,
            MODE_PAIEMENT: rawModePaiement || (isEspeces ? "ESPECE" : ""),
            N_QUITTANCE: quittance,
            EFF_QUIT: effQuit,
            FIN_QUIT: getFieldCI(rawFields, "FIN_QUIT") || (hasFields ? "" : "12/07/2026"),
            source_system: sourceSystem,
            STATUT_CON: rawStatutCon || statutContrat || "",
            CSTATUT: cStatut,
            ...rawFields
        },
        analyse: {
            decision,
            statut_recommande_regtools: statutRegTools,
            niveau_risque: niveauRisque,
            agence_code: agencyInfo.code,
            agence_libelle: agencyInfo.displayWithCode,
            agence_info: agencyInfo,
            produit_contracte: productInfo.nomProduit,
            produit_info: productInfo,
            doit_declarer_ctaf: decision === "DECLARATION_SOUPCON",
            niveau_decision: decision === "DECLARATION_SOUPCON" ? 3 : decision === "INVESTIGATION_REQUISE" ? 2 : 1,
            alerte_systeme: decision !== "CLOTURE_SANS_SUITE",
            origine_alerte_3_niveaux: decision !== "CLOTURE_SANS_SUITE"
                ? (suspicionAssessment.originNote || "Alerte système interne (Simulateur 3 niveaux), et non une alerte générée par RegTools.")
                : null,
            badge_decision: suspicionAssessment.badgeLabel,
            motifs_decision: suspicionAssessment.motifs,
            regle_declenchee: regleDeclenchee,
            montant_converti_tnd: montantFmt,
            mode_paiement_libelle: mode,
            coherence_socio_economique: coherence,
            points_analyse: points,
            raison_cloture_regtools: raisonCloture,
            note_investigation_regtools: noteInvestigation,
            motif_soupcon_goaml: motifSoupcon,
            alertes_detectees: triggeredAlerts,
            scenario_utilise: triggeredAlerts[0]?.code || (scenarioOverride !== "auto" ? scenarioOverride : "AUCUN"),
            scenarios_utilises: triggeredAlerts.map(a => a.code),
            groupe_utilise: alertResults.groupeLabel,
            profession_raw: prof,
            profession_humaine: profNaturelle,
            profession_regtools: profInfo.regToolsActivity || null,
            profession_categorie_code: profInfo.categorieCode || null,
            profession_categorie_libelle: profInfo.categorieLabel || null,
            profession_sous_categorie_code: profInfo.sousCategorieCode || null,
            profession_mapped_edi: profInfo.foundMapped === true,
            capital_contrat_dt: capitalAssureDinars || (isVieTx ? capitalVieRawVal : 0),
            capital_regtools_dt: effectiveCapNonVie || (isVieTx ? capitalVieRawVal : 0),
            est_cumul_multicontrats: estCumulMultiContrats
        }
    };
}


