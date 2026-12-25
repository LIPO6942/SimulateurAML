import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  analyzeTransactionImageWithGroq,
  evaluateTransactionDataWithGroq,
  evaluateTransactionLocally,
  getGroqApiKey,
  setGroqApiKey,
  parseTableText,
  formatFieldsToText,
  EXEMPLE_DOCTEUR,
  EXEMPLE_TAXI,
  getFieldCI,
  parseMontantTnd
} from './groqService.js';
import { resolveAgencyInfo } from './agencesMapping.js';
import { AML_SCENARIOS, resolveProfessionInfo } from './engine.js';

export default function TransactionCaptureAnalyzer() {
  const [inputMode, setInputMode] = useState("text"); // "text" ou "image"
  const [extractedFields, setExtractedFields] = useState(EXEMPLE_TAXI);
  const [pastedText, setPastedText] = useState(() => formatFieldsToText(EXEMPLE_TAXI));
  const [imagePreview, setImagePreview] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [pasteNotice, setPasteNotice] = useState(null);
  const [apiKey, setApiKey] = useState(getGroqApiKey());
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState(null);
  const [showFieldsEditor, setShowFieldsEditor] = useState(false);
  const [scenarioOverride, setScenarioOverride] = useState("auto");
  const [secondaryScenarioOverride, setSecondaryScenarioOverride] = useState("none");
  const [groupeOverride, setGroupeOverride] = useState("auto");
  const [risqueOverride, setRisqueOverride] = useState("auto");
  const [montantRegToolsOverride, setMontantRegToolsOverride] = useState("");
  const [variantSeed, setVariantSeed] = useState(0);
  const [result, setResult] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const dropZoneRef = useRef(null);
  const textAreaRef = useRef(null);

  // Initialisation automatique avec l'exemple pour avoir un résultat dès le départ
  useEffect(() => {
    const defaultEval = evaluateTransactionLocally(EXEMPLE_TAXI);
    setResult(defaultEval);
  }, []);

  // Application de nouvelles données extraites (texte ou image)
  const applyExtractedFields = useCallback((fields, noticeMsg = null) => {
    const multiList = String(fields?.SCENARIOS_REGTOOLS || "")
      .split(",")
      .map(s => s.trim())
      .filter(Boolean);
    const nextScen = fields?.SCENARIO_REGTOOLS || multiList[0] || "auto";
    const nextScen2 = (multiList[1] && multiList[1] !== nextScen) ? multiList[1] : "none";
    const nextGrp = fields?.STATUT_PRO_REGTOOLS || "auto";
    const nextRisk = fields?.RISK_REGTOOLS || "auto";
    const nextMontant = fields?.MONTANT_REGTOOLS || "";
    setScenarioOverride(nextScen);
    setSecondaryScenarioOverride(nextScen2);
    setGroupeOverride(nextGrp);
    setRisqueOverride(nextRisk);
    setMontantRegToolsOverride(nextMontant);
    setVariantSeed(0);
    setExtractedFields(fields);
    setPastedText(formatFieldsToText(fields));
    const evalRes = evaluateTransactionLocally(fields, {
      scenarioOverride: nextScen,
      secondaryScenarioOverride: nextScen2,
      groupeOverride: nextGrp,
      risqueOverride: nextRisk,
      montantRegToolsOverride: nextMontant,
      variantSeed: 0
    });
    setResult(evalRes);
    if (noticeMsg) {
      setPasteNotice(noticeMsg);
      setTimeout(() => setPasteNotice(null), 3500);
    }
  }, []);

  // Détection et parsing du texte (tableau TSV copié, etc.)
  const handlePastedTextContent = useCallback((text) => {
    if (!text || typeof text !== 'string') return false;
    const parsed = parseTableText(text);
    if (parsed && Object.keys(parsed).length >= 2) {
      const count = Object.keys(parsed).length;
      applyExtractedFields(parsed, `✓ Données du tableau collées avec succès (${count} champs extraits) !`);
      setInputMode("text");
      return true;
    }
    return false;
  }, [applyExtractedFields]);

  // Optimisation de l'image (redimensionnement si > 1800px ou > 2 Mo pour l'API Groq)
  const compressImageIfNeeded = (dataUrl, maxDimension = 1800, quality = 0.85) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const needResize = width > maxDimension || height > maxDimension;
        if (!needResize && dataUrl.length < 2 * 1024 * 1024) {
          resolve(dataUrl);
          return;
        }

        if (needResize) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  const handleImageFile = useCallback((file) => {
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = async (e) => {
      const rawDataUrl = e.target.result;
      setImagePreview(rawDataUrl);
      try {
        const optimized = await compressImageIfNeeded(rawDataUrl);
        setImageBase64(optimized);
      } catch {
        setImageBase64(rawDataUrl);
      }
      setInputMode("image");
      setPasteNotice("✓ Capture d'écran chargée avec succès !");
      setTimeout(() => setPasteNotice(null), 3000);
    };
    reader.readAsDataURL(file);
  }, []);

  // Détection globale (image OU texte tabulé) dans les données du presse-papier
  const processClipboardData = useCallback((clipboardData) => {
    if (!clipboardData) return false;

    // 1. Examiner les fichiers directs (ex: capture d'écran Windows Snipping Tool)
    if (clipboardData.files && clipboardData.files.length > 0) {
      for (let i = 0; i < clipboardData.files.length; i++) {
        const file = clipboardData.files[i];
        if (file.type && file.type.startsWith('image/')) {
          handleImageFile(file);
          return true;
        }
      }
    }

    // 2. Examiner les items du presse-papier (e.clipboardData.items)
    if (clipboardData.items && clipboardData.items.length > 0) {
      for (let i = 0; i < clipboardData.items.length; i++) {
        const item = clipboardData.items[i];
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            handleImageFile(file);
            return true;
          }
        }
      }
    }

    // 3. Examiner le texte du presse-papier (tableau copié depuis RegTools / Excel / Web)
    const textData = clipboardData.getData ? clipboardData.getData('text/plain') : null;
    if (textData && textData.trim()) {
      if (handlePastedTextContent(textData)) {
        return true;
      }
    }

    return false;
  }, [handleImageFile, handlePastedTextContent]);

  // Écoute globale de l'événement "Coller" (Ctrl+V) n'importe où dans la page
  useEffect(() => {
    const onPaste = (e) => {
      // Si l'utilisateur est déjà en train de taper dans un champ texte standard autre que la zone globale
      const targetTag = e.target?.tagName?.toLowerCase();
      const isInput = targetTag === 'input' && e.target.type !== 'file';
      if (isInput) return; // Laisser le comportement natif d'un input classique

      const clipboardData = e.clipboardData || window.clipboardData;
      if (processClipboardData(clipboardData)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('paste', onPaste, true);
    document.addEventListener('paste', onPaste, true);
    return () => {
      window.removeEventListener('paste', onPaste, true);
      document.removeEventListener('paste', onPaste, true);
    };
  }, [processClipboardData]);

  // Bouton pour coller directement via l'API presse-papier du navigateur
  const handlePasteFromClipboardApi = async () => {
    try {
      // Priorité au texte si on est en mode texte
      if (navigator.clipboard?.readText) {
        try {
          const text = await navigator.clipboard.readText();
          if (text && handlePastedTextContent(text)) {
            return;
          }
        } catch (e) {
          console.warn("Lecture presse-papier texte non autorisée :", e);
        }
      }

      // Recherche d'image
      if (navigator.clipboard?.read) {
        const clipboardItems = await navigator.clipboard.read();
        for (const item of clipboardItems) {
          for (const type of item.types) {
            if (type.startsWith('image/')) {
              const blob = await item.getType(type);
              handleImageFile(blob);
              return;
            }
          }
        }
      }

      setPasteNotice("Presse-papier prêt : appuyez sur Ctrl + V sur votre clavier !");
      setTimeout(() => setPasteNotice(null), 3500);
    } catch (err) {
      console.warn("Erreur presse-papier:", err);
      setPasteNotice("Presse-papier prêt : appuyez sur Ctrl + V sur votre clavier !");
      setTimeout(() => setPasteNotice(null), 3500);
      if (inputMode === 'text' && textAreaRef.current) {
        textAreaRef.current.focus();
      } else if (dropZoneRef.current) {
        dropZoneRef.current.focus();
      }
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
  };

  const handleSaveApiKey = () => {
    setGroqApiKey(apiKey);
    setShowKeyInput(false);
  };

  const handleFieldChange = (key, value) => {
    const updated = { ...extractedFields, [key]: value };
    setExtractedFields(updated);
    setPastedText(formatFieldsToText(updated));
  };

  // Modification directe du textarea
  const handleTextareaChange = (text) => {
    setPastedText(text);
    const parsed = parseTableText(text);
    if (parsed && Object.keys(parsed).length > 0) {
      const multiList = String(parsed.SCENARIOS_REGTOOLS || "")
        .split(",")
        .map(s => s.trim())
        .filter(Boolean);
      const nextScen = parsed.SCENARIO_REGTOOLS || multiList[0] || scenarioOverride;
      const nextScen2 = (multiList[1] && multiList[1] !== nextScen) ? multiList[1] : secondaryScenarioOverride;
      const nextGrp = parsed.STATUT_PRO_REGTOOLS || groupeOverride;
      const nextRisk = parsed.RISK_REGTOOLS || risqueOverride;
      const nextMontant = parsed.MONTANT_REGTOOLS || montantRegToolsOverride;
      if (parsed.SCENARIO_REGTOOLS) setScenarioOverride(parsed.SCENARIO_REGTOOLS);
      if (multiList[1] && multiList[1] !== nextScen) setSecondaryScenarioOverride(multiList[1]);
      if (parsed.STATUT_PRO_REGTOOLS) setGroupeOverride(parsed.STATUT_PRO_REGTOOLS);
      if (parsed.RISK_REGTOOLS) setRisqueOverride(parsed.RISK_REGTOOLS);
      if (parsed.MONTANT_REGTOOLS) setMontantRegToolsOverride(parsed.MONTANT_REGTOOLS);
      setExtractedFields(parsed);
      const evalRes = evaluateTransactionLocally(parsed, {
        scenarioOverride: nextScen,
        secondaryScenarioOverride: nextScen2,
        groupeOverride: nextGrp,
        risqueOverride: nextRisk,
        montantRegToolsOverride: nextMontant,
        variantSeed
      });
      setResult(evalRes);
    }
  };

  // Mise à jour immédiate lorsqu'on précise le scénario principal / 2ème scénario / statut / risque / cumul RegTools
  const handleContextOverrideChange = (type, value) => {
    let nextScen = scenarioOverride;
    let nextScen2 = secondaryScenarioOverride;
    if (type === 'scenario') {
      nextScen = value;
      if (value === 'NONE' || value === nextScen2) nextScen2 = 'none';
    } else if (type === 'scenario2') {
      nextScen2 = value;
    }

    const nextOpts = {
      scenarioOverride: nextScen,
      secondaryScenarioOverride: nextScen2,
      groupeOverride: type === 'groupe' ? value : groupeOverride,
      risqueOverride: type === 'risque' ? value : risqueOverride,
      montantRegToolsOverride: type === 'montant' ? value : montantRegToolsOverride,
      variantSeed
    };
    if (type === 'scenario') {
      setScenarioOverride(value);
      if (nextScen2 !== secondaryScenarioOverride) setSecondaryScenarioOverride(nextScen2);
    }
    if (type === 'scenario2') setSecondaryScenarioOverride(value);
    if (type === 'groupe') setGroupeOverride(value);
    if (type === 'risque') setRisqueOverride(value);
    if (type === 'montant') setMontantRegToolsOverride(value);
    if (extractedFields && Object.keys(extractedFields).length > 0) {
      setResult(evaluateTransactionLocally(extractedFields, nextOpts));
    }
  };

  // Génère une autre formulation humaine pertinente pour la raison de clôture
  const handleCycleClosureWording = () => {
    const nextSeed = variantSeed + 1;
    setVariantSeed(nextSeed);
    if (extractedFields && Object.keys(extractedFields).length > 0) {
      setResult(evaluateTransactionLocally(extractedFields, {
        scenarioOverride,
        secondaryScenarioOverride,
        groupeOverride,
        risqueOverride,
        montantRegToolsOverride,
        variantSeed: nextSeed
      }));
    }
  };

  // Chargement de l'exemple Chauffeur de Taxi (Badri Issam - 70 DT)
  const handleLoadTaxiExample = () => {
    applyExtractedFields(EXEMPLE_TAXI, "✓ Exemple Chauffeur de Taxi (Badri Issam) chargé !");
    setInputMode("text");
    setImagePreview(null);
    setImageBase64(null);
    setError(null);
  };

  // Chargement de l'exemple Médecin (Dr Ben Salah - 5 579 DT)
  const handleLoadDoctorExample = () => {
    applyExtractedFields(EXEMPLE_DOCTEUR, "✓ Exemple Quittance Médecin chargé !");
    setInputMode("text");
    setImagePreview(null);
    setImageBase64(null);
    setError(null);
  };

  const handleClearText = () => {
    setPastedText("");
    setExtractedFields({});
    setScenarioOverride("auto");
    setSecondaryScenarioOverride("none");
    setGroupeOverride("auto");
    setRisqueOverride("auto");
    setMontantRegToolsOverride("");
    setVariantSeed(0);
    setResult(null);
    if (textAreaRef.current) textAreaRef.current.focus();
  };

  // Lancement de l'analyse IA Groq (Vision si image présente, sinon Text/LLaMA)
  const handleRunAIAnalysis = async () => {
    setLoading(true);
    setError(null);
    try {
      if (inputMode === 'image' && imageBase64 && apiKey) {
        setLoadingStep("Lecture visuelle de la capture via Groq Vision (Qwen 3.8 27B)...");
        const aiResult = await analyzeTransactionImageWithGroq(imageBase64);
        let nextFields = {};
        if (aiResult.champs_extraits) {
          for (const [k, v] of Object.entries(aiResult.champs_extraits)) {
            if (k === 'autres' && v && typeof v === 'object') {
              for (const [ak, av] of Object.entries(v)) {
                if (av !== undefined && av !== null && String(av).trim() !== '') {
                  nextFields[ak] = av;
                }
              }
            } else if (v !== undefined && v !== null && String(v).trim() !== '') {
              nextFields[k] = v;
            }
          }
          setExtractedFields(nextFields);
          setPastedText(formatFieldsToText(nextFields));
        }
        const imgScen = nextFields.SCENARIO_REGTOOLS || scenarioOverride;
        const imgGrp = nextFields.STATUT_PRO_REGTOOLS || groupeOverride;
        const imgRisk = nextFields.RISK_REGTOOLS || risqueOverride;
        const imgMontant = nextFields.MONTANT_REGTOOLS || montantRegToolsOverride;
        if (nextFields.SCENARIO_REGTOOLS && scenarioOverride === "auto") setScenarioOverride(nextFields.SCENARIO_REGTOOLS);
        if (nextFields.STATUT_PRO_REGTOOLS && groupeOverride === "auto") setGroupeOverride(nextFields.STATUT_PRO_REGTOOLS);
        if (nextFields.RISK_REGTOOLS && risqueOverride === "auto") setRisqueOverride(nextFields.RISK_REGTOOLS);
        if (nextFields.MONTANT_REGTOOLS && !montantRegToolsOverride) setMontantRegToolsOverride(nextFields.MONTANT_REGTOOLS);

        if (scenarioOverride !== "auto" || secondaryScenarioOverride !== "none" || groupeOverride !== "auto" || risqueOverride !== "auto" || montantRegToolsOverride) {
          setResult(evaluateTransactionLocally(nextFields, {
            scenarioOverride: imgScen,
            secondaryScenarioOverride,
            groupeOverride: imgGrp,
            risqueOverride: imgRisk,
            montantRegToolsOverride: imgMontant
          }));
        } else {
          setResult(applyLocalClosureWording(aiResult, nextFields, {
            scenarioOverride: imgScen,
            secondaryScenarioOverride,
            groupeOverride: imgGrp,
            risqueOverride: imgRisk,
            montantRegToolsOverride: imgMontant
          }));
        }
      } else {
        setLoadingStep("Évaluation experte LCB-FT / FPADM (financement de la prolifération des armes de destruction massive) en cours...");
        const aiResult = await evaluateTransactionDataWithGroq(extractedFields, {
          scenarioOverride,
          secondaryScenarioOverride,
          groupeOverride,
          risqueOverride,
          montantRegToolsOverride
        });
        setResult(applyLocalClosureWording(aiResult, extractedFields, {
          scenarioOverride,
          secondaryScenarioOverride,
          groupeOverride,
          risqueOverride,
          montantRegToolsOverride,
          variantSeed
        }));
      }
    } catch (err) {
      console.warn("Erreur IA, bascule sur le moteur local :", err);
      setError(`Notice IA : ${err.message}. Résultat calculé via le moteur réglementaire interne.`);
      const localResult = evaluateTransactionLocally(extractedFields, {
        scenarioOverride,
        secondaryScenarioOverride,
        groupeOverride,
        risqueOverride,
        montantRegToolsOverride
      });
      setResult(localResult);
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  };

  // Réévaluation instantanée locale (sans appel réseau)
  const handleRunLocalAnalysis = () => {
    setError(null);
    const localResult = evaluateTransactionLocally(extractedFields, {
      scenarioOverride,
      secondaryScenarioOverride,
      groupeOverride,
      risqueOverride,
      montantRegToolsOverride,
      variantSeed
    });
    setResult(localResult);
  };

  const copyToClipboard = async (text, fieldName) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2500);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedField(fieldName);
      setTimeout(() => setCopiedField(null), 2500);
    }
  };

  const applyLocalClosureWording = (aiResult, fields, options = {}) => {
    if (aiResult?.analyse?.decision !== "CLOTURE_SANS_SUITE") return aiResult;
    const localResult = evaluateTransactionLocally(fields, options);
    const localReason = localResult?.analyse?.raison_cloture_regtools;
    if (localResult?.analyse?.decision !== "CLOTURE_SANS_SUITE" || !localReason) return aiResult;
    return {
      ...aiResult,
      analyse: {
        ...aiResult.analyse,
        raison_cloture_regtools: localReason
      }
    };
  };

  const analyse = result?.analyse || {};
  const isDS = analyse.decision === "DECLARATION_SOUPCON" || analyse.doit_declarer_ctaf === true;
  const isInvestigation = !isDS && (analyse.decision === "INVESTIGATION_REQUISE" || analyse.statut_recommande_regtools === "Investigation");
  const isCloture = !isDS && !isInvestigation;
  const fieldCount = Object.keys(extractedFields).length;
  const rawSrcSysChip = String(getFieldCI(extractedFields, "source_system", "SOURCE_SYSTEM") || "").toLowerCase();
  const rawTypeContratChip = String(getFieldCI(extractedFields, "Type de contrat", "type_de_contrat", "LIB_PRODUIT") || "").toLowerCase();
  const isVieChip = rawSrcSysChip.includes("vie") || rawTypeContratChip.includes("epargne") || rawTypeContratChip.includes("vie") || rawTypeContratChip.includes("capitalisation");
  const rawAgence = getFieldCI(extractedFields, "AGENCE", "CODE_AGENCE", "C_AGENCE", "Canal de souscription", "canal_de_souscription", "agence");
  const agencyInfo = resolveAgencyInfo(rawAgence);
  const rawMaxCapField = getFieldCI(extractedFields, "MAX_CAP", "max_cap");
  const rawValVenteField = getFieldCI(extractedFields, "VAL_VENTE", "val_vente");
  const rawCapitalVieChip = isVieChip ? getFieldCI(extractedFields, "capital") : null;
  const rawCapChipVal = (rawMaxCapField && String(rawMaxCapField).trim() !== "0")
    ? rawMaxCapField
    : (rawValVenteField && String(rawValVenteField).trim() !== "0")
      ? rawValVenteField
      : rawCapitalVieChip;
  const rawCapChipLabel = (rawMaxCapField && String(rawMaxCapField).trim() !== "0")
    ? "max_cap"
    : (rawValVenteField && String(rawValVenteField).trim() !== "0")
      ? "VAL_VENTE"
      : "capital";
  const rawNomChip = getFieldCI(extractedFields, "NOM_ADH", "NomComplet_Souscripteur", "nom_souscripteur", "souscripteur", "nom");
  const rawProfChip = getFieldCI(extractedFields, "LIB_PROF", "Profession ou activite declaree du souscripteur", "profession_souscripteur", "profession", "activite");
  const rawCProfChip = getFieldCI(extractedFields, "C_PROF", "c_prof");
  const profPreviewInfo = resolveProfessionInfo(rawProfChip || "", rawCProfChip || "");
  const rawPrimeChip = getFieldCI(extractedFields, "PRIME_ENCAIS", "prime");
  const rawMChip = getFieldCI(extractedFields, "M");
  const rawModePaiementChip = getFieldCI(extractedFields, "MODE_PAIEMENT", "mode_paiement", "modePaiement");
  const rawPoliceChip = getFieldCI(extractedFields, "N_POLICE", "police");
  const rawStatutChip = getFieldCI(extractedFields, "STATUT_CON", "Statut du contrat", "statut_contrat");

  return (
    <div className="analyzer-container anim-up">
      {/* ─── BANDEAU SUPÉRIEUR ────────────────────────────────────────────── */}
      <div className="analyzer-header card">
        <div className="analyzer-header-content">
          <div>
            <div className="badge-tag">ASSISTANT REGTOOLS & CONFORMITÉ AML</div>
            <h2 className="analyzer-title">
              📋 Analyseur Intelligent de Données & Captures RegTools
            </h2>
            <p className="analyzer-subtitle">
              Collez directement le <strong>tableau de données (CLÉ / VALEUR)</strong> copié depuis RegTools pour une précision à 100%, ou une <strong>capture d'écran</strong>.
              L'outil analyse immédiatement la légitimité AML de la transaction et génère la <strong>Raison de clôture</strong> et la <strong>Note d'investigation</strong> à reporter dans RegTools.
            </p>
          </div>
          <div className="analyzer-header-actions">
            <button
              className="btn-sec"
              onClick={() => setShowKeyInput(!showKeyInput)}
              title="Configurer la clé API Groq"
            >
              🔑 Clé Groq {apiKey ? "✓" : "⚠️"}
            </button>
            <button
              className="btn-accent"
              onClick={handleLoadTaxiExample}
              title="Charger l'exemple réel Chauffeur de Taxi (Badri Issam - 70 DT)"
            >
              🚕 Exemple Taxi (Badri Issam)
            </button>
            <button
              className="btn-sec"
              onClick={handleLoadDoctorExample}
              title="Charger l'exemple Médecin (Dr Ben Salah - Espèces > 5 000 DT)"
            >
              🩺 Exemple Médecin
            </button>
          </div>
        </div>

        {/* Configuration de la clé API Groq */}
        {showKeyInput && (
          <div className="api-key-box anim-fade">
            <div className="api-key-header">
              <strong>Configuration de la clé API Groq (Optionnel)</strong>
              <small>Permet d'utiliser les modèles LLM LLaMA / Qwen pour enrichir l'argumentaire juridique.</small>
            </div>
            <div className="api-key-input-row">
              <input
                type="password"
                placeholder="gsk_..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="fld-inp"
              />
              <button className="run" onClick={handleSaveApiKey}>Enregistrer</button>
              <button className="btn-sec" onClick={() => setShowKeyInput(false)}>Fermer</button>
            </div>
          </div>
        )}
      </div>

      {/* ─── ZONE D'IMPORTATION : TEXTE OU CAPTURE D'ÉCRAN ─────────────────── */}
      <div className="analyzer-drop-zone-card card">
        {pasteNotice && (
          <div className="paste-success-alert anim-fade">
            <span>{pasteNotice}</span>
          </div>
        )}

        {/* ONGLETS DE SÉLECTION DU MODE DE SAISIE */}
        <div className="input-mode-tabs">
          <button
            type="button"
            className={`input-mode-btn ${inputMode === 'text' ? 'active' : ''}`}
            onClick={() => setInputMode('text')}
          >
            📋 Coller le texte du tableau <span className="mode-badge-rec">100% Précis</span>
          </button>
          <button
            type="button"
            className={`input-mode-btn ${inputMode === 'image' ? 'active' : ''}`}
            onClick={() => setInputMode('image')}
          >
            📸 Capture d'écran (Image)
          </button>
        </div>

        <div className="drop-zone-grid">
          {/* PANNEAU DE GAUCHE : SAISIE TEXTE OU IMAGE */}
          {inputMode === 'text' ? (
            <div className="paste-text-wrapper">
              <div className="paste-text-toolbar">
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-accent"
                    onClick={handlePasteFromClipboardApi}
                    title="Coller directement le texte présent dans votre presse-papier"
                  >
                    📋 Coller du presse-papier
                  </button>
                  <button
                    type="button"
                    className="btn-sec"
                    onClick={handleClearText}
                    title="Effacer le contenu de la zone de texte"
                  >
                    🧹 Effacer
                  </button>
                </div>
                <div className="detected-fields-pill">
                  ✓ {fieldCount} champ{fieldCount > 1 ? 's' : ''} détecté{fieldCount > 1 ? 's' : ''}
                </div>
              </div>

              <textarea
                ref={textAreaRef}
                className="paste-textarea"
                rows={12}
                value={pastedText}
                onChange={(e) => handleTextareaChange(e.target.value)}
                placeholder={`Collez ici le tableau copié depuis RegTools (CLÉ / VALEUR)\n\nExemple :\nCLÉ\tVALEUR\nN_CLIENT\t670047\nLIB_PROF\tCHAUFFEUR DE TAXI\nPRIME_ENCAIS\t70416\n...`}
              />

              {/* Puces de prévisualisation en temps réel */}
              <div className="quick-preview-chips">
                <span className="preview-chip">👤 Sociétaire: <strong>{rawNomChip || "N/A"}</strong></span>
                <span className="preview-chip" title={profPreviewInfo.categorieLabel ? `Nomenclature RegTools : Cat. ${profPreviewInfo.categorieCode} (${profPreviewInfo.categorieLabel}) · Sous-cat. ${profPreviewInfo.sousCategorieCode}` : undefined}>
                  💼 Profession: <strong>{rawProfChip || "N/A"}</strong>
                  {rawProfChip && (profPreviewInfo.regToolsActivity || profPreviewInfo.humanLabel) && (
                    profPreviewInfo.foundMapped && profPreviewInfo.regToolsActivity
                      ? (profPreviewInfo.regToolsActivity.toLowerCase() !== String(rawProfChip).toLowerCase().trim() && (
                        <> → <span style={{ color: 'var(--text-success)', fontWeight: 700 }}>{profPreviewInfo.regToolsActivity}</span></>
                      ))
                      : (profPreviewInfo.humanLabel && profPreviewInfo.humanLabel !== String(rawProfChip).toLowerCase().trim() && (
                        <> → <span style={{ color: 'var(--text-success)', fontWeight: 700 }}>{profPreviewInfo.humanLabel}</span></>
                      ))
                  )}
                </span>
                {result?.analyse?.produit_contracte && (
                  <span className="preview-chip" style={{ borderColor: 'var(--accent-color)', background: 'rgba(59, 130, 246, 0.1)' }}>
                    📦 Produit: <strong>{result.analyse.produit_contracte}</strong>
                  </span>
                )}
                <span className="preview-chip">💰 Prime: <strong>{result?.analyse?.montant_converti_tnd || (rawPrimeChip ? rawPrimeChip + ' millimes' : "N/A")}</strong></span>
                {rawCapChipVal && (
                  <span className="preview-chip">
                    🏦 Capital ({rawCapChipLabel}): <strong>{parseMontantTnd(rawCapChipVal, 0, { isVie: isVieChip }).toLocaleString('fr-TN')} DT</strong>
                  </span>
                )}
                {montantRegToolsOverride && (
                  <span className="preview-chip" style={{ borderColor: 'var(--text-accent)' }}>
                    🎯 Cumul RegTools: <strong>{parseMontantTnd(montantRegToolsOverride, 0, { isVie: isVieChip }).toLocaleString('fr-TN')} DT</strong>
                  </span>
                )}
                <span className="preview-chip">
                  💳 Mode: <strong>{result?.analyse?.mode_paiement_libelle || rawModePaiementChip || (String(rawMChip) === "1" ? "Espèces (M=1)" : rawMChip ? `Autre (M=${rawMChip})` : "Non précisé")}</strong>
                </span>
                <span className="preview-chip">📑 Police: <strong>{rawPoliceChip || "N/A"}</strong></span>
                <span className="preview-chip">🏢 Agence: <strong>{agencyInfo.displayWithCode}</strong></span>
                {agencyInfo.found && agencyInfo.gouvernorat && (
                  <span className="preview-chip">📍 Gouvernorat: <strong>{agencyInfo.gouvernorat}</strong></span>
                )}
                {agencyInfo.found && agencyInfo.chef && (
                  <span className="preview-chip">👤 Chef d'agence: <strong>{agencyInfo.chef}</strong></span>
                )}
                {agencyInfo.found && agencyInfo.messagerie && (
                  <span className="preview-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    ✉️ Email agence: <strong>{agencyInfo.messagerie}</strong>
                    <button
                      type="button"
                      className="btn-sec btn-sm"
                      onClick={() => copyToClipboard(agencyInfo.messagerie, 'agency-email')}
                      aria-label={`Copier l'e-mail de ${agencyInfo.displayNoCode}`}
                      title="Copier l'adresse e-mail de l'agence ou succursale"
                    >
                      {copiedField === 'agency-email' ? "✓ Copié" : "📋 Copier"}
                    </button>
                  </span>
                )}
                {rawStatutChip && (
                  <span className="preview-chip">⚠️ Statut contrat: <strong>{rawStatutChip}</strong></span>
                )}
              </div>
            </div>
          ) : (
            <div
              ref={dropZoneRef}
              className={`drop-zone ${imagePreview ? 'has-image' : ''}`}
              tabIndex={0}
              title="Cliquez ici et faites Ctrl + V pour coller votre capture d'écran"
              onPaste={(e) => {
                const cb = e.clipboardData || window.clipboardData;
                if (processClipboardData(cb)) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleImageFile(file);
              }}
            >
              {imagePreview ? (
                <div className="image-preview-wrapper">
                  <img src={imagePreview} alt="Aperçu capture" className="captured-image" />
                  <button
                    className="remove-img-btn"
                    onClick={() => {
                      setImagePreview(null);
                      setImageBase64(null);
                    }}
                    title="Supprimer cette capture"
                  >
                    ✕ Supprimer
                  </button>
                  <div className="image-overlay-info">
                    ✓ Capture chargée depuis le presse-papier
                  </div>
                </div>
              ) : (
                <div className="drop-zone-placeholder">
                  <div className="drop-icon">📸</div>
                  <div className="drop-main-text">
                    <strong>Collez la capture d'écran avec Ctrl + V</strong>
                  </div>
                  <div className="drop-sub-text">
                    Faites votre capture d'écran (Win + Shift + S) puis tapez <strong>Ctrl + V</strong> n'importe où !
                  </div>
                  <div style={{ marginTop: 14 }}>
                    <button
                      type="button"
                      className="btn-accent paste-btn-large"
                      onClick={handlePasteFromClipboardApi}
                      title="Cliquez pour coller l'image présente dans votre presse-papier"
                    >
                      📋 Coller la capture du presse-papier
                    </button>
                  </div>
                  <label className="browse-file-sublink">
                    ou importer une image depuis l'ordinateur
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {/* PANNEAU DE DROITE : ASTUCES & ACTIONS RAPIDES */}
          <div className="drop-zone-side">
            <div className="side-tips">
              <h4>💡 Comment l'utiliser en 3 secondes :</h4>
              <ol>
                <li>
                  <strong>Méthode Texte (Recommandée & 100% fidèle) :</strong> Sélectionnez le tableau dans RegTools avec la souris, tapez <code>Ctrl + C</code>, puis faites <strong>Ctrl + V</strong> ici.
                </li>
                <li>
                  <strong>Méthode Image :</strong> Faites <code>Win + Shift + S</code>, puis <strong>Ctrl + V</strong> ici.
                </li>
                <li>
                  Les résultats s'affichent instantanément avec la <strong>Raison</strong> et la <strong>Note</strong> prêtes à être copiées dans RegTools !
                </li>
              </ol>
            </div>

            {/* CONTEXTE D'ALERTE REGTOOLS (SCÉNARIO / STATUT PRO / RISQUE) */}
            <div style={{ background: 'var(--bg-accent)', border: '1px solid var(--border-color)', borderRadius: 8, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                🎯 Contexte de l'alerte RegTools
              </div>
              <div className="fld" style={{ gap: 4 }}>
                <label style={{ fontSize: '0.76rem' }}>Scénario principal déclenché dans RegTools</label>
                <select
                  className="fld-inp"
                  style={{ fontSize: '0.82rem', padding: '6px 8px' }}
                  value={scenarioOverride}
                  onChange={(e) => handleContextOverrideChange('scenario', e.target.value)}
                >
                  <option value="auto">
                    {scenarioOverride !== "auto"
                      ? "⚡ Revenir à la détection automatique"
                      : `⚡ Détection auto (${analyse.scenario_utilise && analyse.scenario_utilise !== "AUCUN" ? analyse.scenario_utilise : "Sous seuil espèces"})`}
                  </option>
                  {AML_SCENARIOS.map(sc => (
                    <option key={sc.code} value={sc.code}>
                      {sc.code} — {sc.description}
                    </option>
                  ))}
                  <option value="NONE">Aucun scénario (contrôle espèces seul)</option>
                </select>
              </div>
              <div className="fld" style={{ gap: 4 }}>
                <label style={{ fontSize: '0.76rem' }}>2ème scénario simultané (si double alerte)</label>
                <select
                  className="fld-inp"
                  style={{ fontSize: '0.82rem', padding: '6px 8px' }}
                  value={secondaryScenarioOverride}
                  disabled={scenarioOverride === "NONE"}
                  onChange={(e) => handleContextOverrideChange('scenario2', e.target.value)}
                >
                  <option value="none">— Aucun (un seul scénario) —</option>
                  {AML_SCENARIOS.filter(sc => sc.code !== scenarioOverride).map(sc => (
                    <option key={sc.code} value={sc.code}>
                      + {sc.code} — {sc.description}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div className="fld" style={{ gap: 4 }}>
                  <label style={{ fontSize: '0.76rem' }}>Statut pro (RegTools)</label>
                  <select
                    className="fld-inp"
                    style={{ fontSize: '0.8rem', padding: '6px 8px' }}
                    value={groupeOverride}
                    onChange={(e) => handleContextOverrideChange('groupe', e.target.value)}
                  >
                    <option value="auto">Auto (Statut / LIB_PROF)</option>
                    <option value="faible">G1 — Indép. / Étud. / Sans prof. (70k)</option>
                    <option value="moyen">G2 — Salarié / Fonct. (150k)</option>
                    <option value="retraite">G3 — Retraité (200k)</option>
                    <option value="eleve">G4 — Chef ent. / Prof. lib. (500k)</option>
                  </select>
                </div>
                <div className="fld" style={{ gap: 4 }}>
                  <label style={{ fontSize: '0.76rem' }}>Risque (RegTools)</label>
                  <select
                    className="fld-inp"
                    style={{ fontSize: '0.8rem', padding: '6px 8px' }}
                    value={risqueOverride}
                    onChange={(e) => handleContextOverrideChange('risque', e.target.value)}
                  >
                    <option value="auto">RM / Risque Moyen / Faible</option>
                    <option value="RE">Risque Élevé (RE)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="analyzer-cta-buttons">
              <button
                className="run main-analyze-btn"
                onClick={handleRunAIAnalysis}
                disabled={loading}
              >
                {loading ? "⏳ Analyse en cours..." : "🚀 Analyser la transaction"}
              </button>
              <button
                className="btn-sec"
                onClick={handleRunLocalAnalysis}
                title="Évaluation déterministe immédiate"
              >
                ⚡ Réévaluer immédiatement
              </button>
            </div>

            {loading && (
              <div className="loading-indicator">
                <div className="spinner"></div>
                <span>{loadingStep || "Traitement des données de conformité..."}</span>
              </div>
            )}

            {error && (
              <div className="notice-box">
                {error}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── RÉSULTATS DÉCISIONNELS & GÉNÉRATION DE TEXTES POUR REGTOOLS ──── */}
      {result && (
        <div className="analyzer-results-section anim-up">
          {/* CARTE VERDICT PRINCIPAL */}
          <div className={`verdict-banner ${isCloture ? 'verdict-banner-success' : isDS ? 'verdict-banner-danger' : 'verdict-banner-investigation'}`}>
            <div className="verdict-banner-left">
              <div className="verdict-icon">
                {isCloture ? "🟢" : isDS ? "🔴" : "🟠"}
              </div>
              <div>
                <div className="verdict-tag">
                  VERDICT DU CONTRÔLE AML · {isDS ? "NIVEAU 3 : SOUPÇON FORT (ALERTE SYSTÈME)" : isInvestigation ? "NIVEAU 2 : INVESTIGATION (ALERTE SYSTÈME)" : "NIVEAU 1 : CLÔTURE"}
                </div>
                <h3 className="verdict-heading">
                  {isCloture
                    ? "CLÔTURE DU DOSSIER RECOMMANDÉE (Soupçon écarté / Faux positif)"
                    : isDS
                      ? "DÉCLARATION DE SOUPÇON RECOMMANDÉE (Soupçon fort caractérisé, CTAF)"
                      : "INVESTIGATION REQUISE (Vérification documentaire en agence)"}
                </h3>
                <div className="verdict-meta">
                  Règle : <strong>{analyse.regle_declenchee || "Paiement en espèce"}</strong> ·
                  Montant : <strong>{analyse.montant_converti_tnd || "70.416 TND"}</strong> ·
                  Mode : <strong>{analyse.mode_paiement_libelle || "Espèces (M=1)"}</strong> ·
                  Agence : <strong>{analyse.agence_libelle || agencyInfo.displayWithCode}</strong>
                  {(analyse.agence_info?.gouvernorat || agencyInfo.gouvernorat) && (
                    <> ({analyse.agence_info?.gouvernorat || agencyInfo.gouvernorat})</>
                  )}
                  {(analyse.agence_info?.chef || agencyInfo.chef || analyse.agence_info?.messagerie || agencyInfo.messagerie) && (
                    <> · Contact : <strong>{[analyse.agence_info?.chef || agencyInfo.chef, analyse.agence_info?.messagerie || agencyInfo.messagerie].filter(Boolean).join(" / ")}</strong></>
                  )}
                  {(analyse.agence_info?.messagerie || agencyInfo.messagerie) && (
                    <button
                      type="button"
                      className="btn-sec btn-sm"
                      style={{ marginLeft: 6 }}
                      onClick={() => copyToClipboard(analyse.agence_info?.messagerie || agencyInfo.messagerie, 'agency-email')}
                      title="Copier l'adresse e-mail de l'agence ou succursale"
                    >
                      {copiedField === 'agency-email' ? "✓ E-mail copié" : "📋 Copier e-mail"}
                    </button>
                  )} ·
                  Risque : <span className={`risk-badge risk-${(analyse.niveau_risque || analyse.niveauRisque || "FAIBLE").toLowerCase()}`}>{analyse.niveau_risque || analyse.niveauRisque || "FAIBLE"}</span>
                  {(isDS || isInvestigation) && (
                    <>
                      {" · "}
                      <span className={isDS ? "badge-ds-recommandee" : "badge-investigation"} style={{ marginLeft: 4 }}>
                        {isDS ? "🔴 DS Recommandée" : "🟠 Investigation requise"}
                      </span>
                      {" "}
                      <span
                        className="chip c-blu"
                        style={{ marginLeft: 4 }}
                        title={analyse.origine_alerte_3_niveaux || "Alerte système interne (Simulateur 3 niveaux), et non une alerte générée par RegTools."}
                      >
                        ⚙️ Alerte système interne (et non RegTools)
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="verdict-banner-right">
              <div className="statut-recommande-box">
                <div className="statut-recommande-lbl">Statut à choisir dans RegTools :</div>
                <div className="statut-recommande-val">
                  {isCloture
                    ? "✓ Clôturé"
                    : isDS
                      ? "🔴 Investigation (DS CTAF)"
                      : "⚠ Investigation"}
                </div>
              </div>
            </div>
          </div>

          {analyse.motifs_decision?.length > 0 && (
            <div
              className="card anim-up"
              style={{
                marginBottom: 14,
                padding: '10px 14px',
                borderLeft: `4px solid ${isDS ? '#dc2626' : '#f59e0b'}`,
                background: isDS ? 'rgba(220, 38, 38, 0.08)' : 'rgba(245, 158, 11, 0.08)'
              }}
            >
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: isDS ? '#ef4444' : '#f59e0b', marginBottom: 4 }}>
                {isDS
                  ? "🔴 DS Recommandée : critères cumulatifs de soupçon fort :"
                  : "🟠 Investigation requise : vérifications demandées avant toute décision de DS :"}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                ⚙️ Alerte système interne (Simulateur 3 niveaux), et non une alerte générée par RegTools.
              </div>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem' }}>
                {analyse.motifs_decision.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {/* SCÉNARIO(S) CAPTÉ(S) & SÉLECTEUR INTERACTIF MULTI-SCÉNARIOS */}
          {(() => {
            const detectedCode = analyse.scenario_utilise && analyse.scenario_utilise !== "AUCUN"
              ? analyse.scenario_utilise
              : (analyse.alertes_detectees?.[0]?.code || "NONE");
            const activeAlerts = analyse.alertes_detectees || [];
            const activeCode = scenarioOverride !== "auto" ? scenarioOverride : detectedCode;
            const activeScenario = AML_SCENARIOS.find(s => s.code === activeCode);
            const isManual = scenarioOverride !== "auto" || secondaryScenarioOverride !== "none";
            const isMulti = activeAlerts.length >= 2;

            return (
              <div className="card anim-up" style={{ marginBottom: 16, borderLeft: `4px solid ${isMulti ? '#f59e0b' : isManual ? 'var(--text-accent)' : 'var(--text-warning)'}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: '1 1 320px' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: 4 }}>
                      {isMulti
                        ? `⚡ Double alerte RegTools (${activeAlerts.length} scénarios simultanés)`
                        : isManual
                          ? "✏️ Scénario sélectionné manuellement"
                          : "🔍 Scénario capté automatiquement"}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {activeAlerts.length > 0 ? (
                        activeAlerts.map(al => (
                          <span
                            key={al.id || al.code}
                            className={`chip ${al.gravite === 'critique' ? 'c-red' : 'c-ora'}`}
                            style={{ padding: '5px 10px', fontSize: '0.84rem', fontWeight: 700 }}
                          >
                            {al.code} — {al.label}
                          </span>
                        ))
                      ) : (
                        <span className={`chip ${activeScenario ? (activeScenario.gravite === 'critique' ? 'c-red' : 'c-ora') : 'c-grn'}`} style={{ padding: '5px 10px', fontSize: '0.86rem', fontWeight: 700 }}>
                          {activeScenario ? `${activeScenario.code} — ${activeScenario.description}` : "Aucun scénario — Contrôle espèces sous seuil (< 5 000 DT)"}
                        </span>
                      )}
                      {analyse.groupe_utilise && (
                        <span className="chip" style={{ fontSize: '0.78rem' }}>
                          Statut / Groupe : {analyse.groupe_utilise}
                        </span>
                      )}
                      {analyse.profession_regtools && (
                        <span
                          className="chip"
                          style={{ fontSize: '0.78rem' }}
                          title={analyse.profession_categorie_libelle ? `Cat. ${analyse.profession_categorie_code} (${analyse.profession_categorie_libelle}) · Sous-cat. ${analyse.profession_sous_categorie_code}` : undefined}
                        >
                          👔 Activité RegTools : {analyse.profession_regtools}
                          {analyse.profession_categorie_code ? ` (${analyse.profession_categorie_code}.${analyse.profession_sous_categorie_code})` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', flex: '1 1 340px', justifyContent: 'flex-end' }}>
                    <div className="fld" style={{ gap: 2, minWidth: 215 }}>
                      <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        Scénario 1 (adapte les textes) :
                      </label>
                      <select
                        className="fld-inp"
                        style={{ fontSize: '0.82rem', padding: '6px 8px' }}
                        value={scenarioOverride}
                        onChange={(e) => handleContextOverrideChange('scenario', e.target.value)}
                      >
                        <option value="auto">
                          {scenarioOverride !== "auto"
                            ? "⚡ Revenir à la détection automatique"
                            : `⚡ Auto (${detectedCode !== "NONE" ? detectedCode : "Sous seuil espèces"})`}
                        </option>
                        {AML_SCENARIOS.map(sc => (
                          <option key={sc.code} value={sc.code}>
                            {sc.code} — {sc.description}
                          </option>
                        ))}
                        <option value="NONE">Aucun scénario (contrôle espèces sous seuil)</option>
                      </select>
                    </div>
                    <div className="fld" style={{ gap: 2, minWidth: 205 }}>
                      <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        + 2ème scénario simultané :
                      </label>
                      <select
                        className="fld-inp"
                        style={{ fontSize: '0.82rem', padding: '6px 8px' }}
                        value={secondaryScenarioOverride}
                        disabled={scenarioOverride === "NONE"}
                        onChange={(e) => handleContextOverrideChange('scenario2', e.target.value)}
                      >
                        <option value="none">— Aucun (1 seul scénario) —</option>
                        {AML_SCENARIOS.filter(sc => sc.code !== scenarioOverride).map(sc => (
                          <option key={sc.code} value={sc.code}>
                            + {sc.code} — {sc.description}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="fld" style={{ gap: 2, minWidth: 165 }}>
                      <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        Statut pro (RegTools) :
                      </label>
                      <select
                        className="fld-inp"
                        style={{ fontSize: '0.8rem', padding: '6px 8px' }}
                        value={groupeOverride}
                        onChange={(e) => handleContextOverrideChange('groupe', e.target.value)}
                      >
                        <option value="auto">Auto (LIB_PROF)</option>
                        <option value="faible">G1 — Indép. / Étud. (70k)</option>
                        <option value="moyen">G2 — Salarié / Fonct. (150k)</option>
                        <option value="retraite">G3 — Retraité (200k)</option>
                        <option value="eleve">G4 — Chef ent. / Lib. (500k)</option>
                      </select>
                    </div>
                    <div className="fld" style={{ gap: 2, minWidth: 165 }}>
                      <label style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        Cumul / Montant RegTools (DT ou millimes) :
                      </label>
                      <input
                        type="text"
                        className="fld-inp"
                        style={{ fontSize: '0.8rem', padding: '6px 8px' }}
                        placeholder="ex: 80000 ou 80,000,000"
                        value={montantRegToolsOverride}
                        onChange={(e) => handleContextOverrideChange('montant', e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                {!montantRegToolsOverride && analyse.capital_contrat_dt > 0 && analyse.capital_contrat_dt <= 70000 && (activeCode === "SCEN_01" || activeCode === "SCEN_08" || activeCode === "SCEN_11") && (
                  <div style={{ marginTop: 8, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    ℹ️ Les <strong>{analyse.capital_contrat_dt.toLocaleString('fr-TN')} DT</strong> viennent du champ <code>max_cap</code> / <code>VAL_VENTE</code> de cette police. Si RegTools affiche un cumul multi-contrats (ex. <code>80,000,000</code> = 80 000 DT), saisissez-le dans <em>« Cumul / Montant RegTools »</em> (ou collez la ligne <code>max_cap &gt; ...</code> avec le tableau).
                  </div>
                )}
                {!montantRegToolsOverride && activeCode === "SCEN_10" && (
                  <div style={{ marginTop: 8, fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    ℹ️ Règle fractionnement <strong>SCEN_10</strong> : si cette quittance est <code>≤ 5 000 DT</code> mais que la somme des primes espèces sur <strong>1 an</strong> dépasse <code>10 000 DT</code>, saisissez ce cumul annuel (ex. <code>12000</code>) dans <em>« Cumul / Montant RegTools »</em>.
                  </div>
                )}

                {activeAlerts.length > 1 && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border-color)', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                      ✅ La Raison et la Note d'investigation synthétisent conjointement ces {activeAlerts.length} scénarios ({activeAlerts.map(a => `${a.code} : ${a.valeurs}`).join(" · ")}).
                    </span>
                    {secondaryScenarioOverride !== "none" && (
                      <button
                        type="button"
                        className="btn-sec btn-sm"
                        onClick={() => handleContextOverrideChange('scenario2', 'none')}
                      >
                        ✕ Retirer le 2ème scénario ({secondaryScenarioOverride})
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* GRILLE DES LIVRABLES DÉCISIONNELS (CLÔTURE, INVESTIGATION, SOUPÇON) */}
          <div className="copy-cards-grid">
            {/* CARTE 1 : RAISON DE CLÔTURE (CHAMP ROUGE REGTOOLS) */}
            <div className="copy-card card highlight-card">
              <div className="copy-card-header">
                <div>
                  <div className="target-field-tag red-tag">
                    {isCloture
                      ? "Champ obligatoire RegTools : Raison *"
                      : isDS
                        ? "Blocage RegTools : Escalade Conformité / DS *"
                        : "Action RegTools : Motif d'investigation"}
                  </div>
                  <h3 className="copy-card-title">
                    {isCloture
                      ? "📝 Raison de clôture"
                      : isDS
                        ? "🚨 Blocage de clôture (DS CTAF)"
                        : "⚠️ Motif d'investigation"}
                  </h3>
                  <p className="copy-card-desc">
                    {isCloture
                      ? <>À coller directement dans le champ en rouge <em>« La raison est obligatoire »</em></>
                      : isDS
                        ? <>Ne pas clôturer dans RegTools — motif de maintien pour Déclaration de Soupçon</>
                        : <>Dossier maintenu en investigation — motif de demande de justificatif</>}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {isCloture && (
                    <button
                      type="button"
                      className="btn-sec btn-sm"
                      onClick={handleCycleClosureWording}
                      title="Proposer une autre formulation humaine pour la raison de clôture"
                    >
                      ↻ Autre formulation
                    </button>
                  )}
                  <button
                    className={`copy-action-btn ${copiedField === 'raison' ? 'copied' : ''}`}
                    onClick={() => copyToClipboard(analyse.raison_cloture_regtools, 'raison')}
                  >
                    {copiedField === 'raison' ? '✓ Copié !' : (isCloture ? '📋 Copier la Raison' : '📋 Copier le Motif')}
                  </button>
                </div>
              </div>
              <div className="copy-text-box">
                {analyse.raison_cloture_regtools}
              </div>
            </div>

            {/* CARTE 2 : NOTE D'INVESTIGATION (SECTION INVESTIGATION REGTOOLS) */}
            <div className="copy-card card highlight-card">
              <div className="copy-card-header">
                <div>
                  <div className="target-field-tag blue-tag">Encadré RegTools : Investigation</div>
                  <h3 className="copy-card-title">🔍 Note d'investigation détaillée</h3>
                  <p className="copy-card-desc">
                    À coller dans la zone <em>« Écrire une note... »</em> pour archiver l'analyse
                  </p>
                </div>
                <button
                  className={`copy-action-btn ${copiedField === 'note' ? 'copied' : ''}`}
                  onClick={() => copyToClipboard(analyse.note_investigation_regtools, 'note')}
                >
                  {copiedField === 'note' ? '✓ Note copiée !' : '📋 Copier la Note'}
                </button>
              </div>
              <div className="copy-text-box note-box">
                <pre>{analyse.note_investigation_regtools}</pre>
              </div>
            </div>

            {/* CARTE 3 : DÉCLARATION DE SOUPÇON (CTAF / goAML) */}
            {(() => {
              const doitDeclarer = isDS;
              const enInvestigation = isInvestigation;
              const defaultNonDeclarer = enInvestigation
                ? `Aucune Déclaration de Soupçon (DS) à ce stade — Investigation complémentaire requise.\n\nLes éléments actuels nécessitent une vérification documentaire auprès de l'agence (${analyse.agence_libelle || agencyInfo.displayWithCode}) avant de statuer entre clôture ou escalade CTAF, au regard de l'article 125 de la Loi organique n°2015-26 et des articles 12-13 du Règlement CGA n°02/2019.`
                : `Il n'y a pas lieu de déclarer pour ce cas.\n\nAu vu des informations disponibles sur le client, le produit et l'opération, aucun élément de soupçon n'a été identifié à ce stade; le criblage des listes et mesures de gel liés au FPADM (financement de la prolifération des armes de destruction massive) n'est réputé réalisé que s'il est documenté dans le dossier. L'opération sur le produit contracté${analyse.produit_contracte ? ' (' + analyse.produit_contracte + ')' : ''} ne fait pas apparaître, au vu des éléments examinés, de soupçon justifiant une déclaration à la CTAF à ce stade (art. 125 de la Loi organique n°2015-26 modifiée par n°2019-09 ; arts. 12-13 du Règlement CGA n°02/2019).`;
              const texteAAfficher = (!doitDeclarer && (!analyse.motif_soupcon_goaml || analyse.motif_soupcon_goaml.startsWith("DÉCLARATION DE SOUPÇON")))
                ? defaultNonDeclarer
                : (analyse.motif_soupcon_goaml || defaultNonDeclarer);

              const card3TagStyle = doitDeclarer
                ? { background: 'rgba(220, 38, 38, 0.15)', color: '#ef4444', borderColor: '#dc2626' }
                : enInvestigation
                  ? { background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', borderColor: '#f59e0b' }
                  : { background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', borderColor: '#10b981' };

              return (
                <div className="copy-card card highlight-card" style={{ gridColumn: '1 / -1' }}>
                  <div className="copy-card-header">
                    <div>
                      <div className="target-field-tag" style={card3TagStyle}>
                        {doitDeclarer
                          ? "Déclaration CTAF / goAML : art. 125 Loi n°2015-26 ; arts. 12-13 Règlement CGA n°02/2019"
                          : enInvestigation
                            ? "Contrôle CTAF / goAML : En attente d'investigation"
                            : "Contrôle CTAF / goAML : Aucune déclaration requise"}
                      </div>
                      <h3 className="copy-card-title">
                        {doitDeclarer
                          ? "🚨 Déclaration de Soupçon Recommandée (DS / CTAF)"
                          : enInvestigation
                            ? "⏳ Déclaration de Soupçon : Suspendue (Investigation)"
                            : "🛡️ Déclaration de Soupçon (DS / CTAF) : Non applicable"}
                      </h3>
                      <p className="copy-card-desc">
                        {doitDeclarer
                          ? "Argumentaire juridique et motifs cumulatifs de soupçon fort pour transmission à la CTAF"
                          : enInvestigation
                            ? "Pas de DS à ce stade — attente des justificatifs demandés à l'agence"
                            : "Il n'y a pas lieu de déclarer pour ce cas — Dossier conforme / soupçon écarté"}
                      </p>
                    </div>
                    <button
                      className={`copy-action-btn ${copiedField === 'soupcon' ? 'copied' : ''}`}
                      onClick={() => copyToClipboard(texteAAfficher, 'soupcon')}
                    >
                      {copiedField === 'soupcon'
                        ? (doitDeclarer ? '✓ Soupçon copié !' : '✓ Mention copiée !')
                        : (doitDeclarer ? "📋 Copier l'Argumentaire CTAF" : "📋 Copier la mention")}
                    </button>
                  </div>
                  <div className="copy-text-box note-box" style={!doitDeclarer ? { borderLeft: '3px solid #10b981' } : {}}>
                    <pre>{texteAAfficher}</pre>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* DÉTAILS DE L'ANALYSE DE COHÉRENCE */}
          <div className="card analysis-details-card">
            <div className="card-hd">
              <h3 className="card-tit">⚖️ Points clés du diagnostic réglementaire</h3>
              <button
                className="btn-link"
                onClick={() => setShowFieldsEditor(!showFieldsEditor)}
              >
                {showFieldsEditor ? "Masquer les données du tableau" : "🔍 Voir / Modifier les données extraites du tableau"}
              </button>
            </div>

            <ul className="points-list">
              {analyse.points_analyse?.map((pt, idx) => (
                <li key={idx} className="point-item">
                  <span className="point-bullet">✓</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* TABLEAU ÉDITABLE DES CHAMPS EXTRAITS DE LA CAPTURE */}
          {showFieldsEditor && (
            <div className="card fields-table-card anim-up">
              <div className="card-hd">
                <div>
                  <h3 className="card-tit">📊 Champs extraits du tableau (Infos supplémentaires)</h3>
                  <small className="card-desc">
                    Vous pouvez modifier une valeur (ex: changer la profession en « SANS PROFESSION ») puis cliquer sur Réévaluer pour observer le changement de verdict.
                  </small>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="run" onClick={handleRunLocalAnalysis}>
                    ⚡ Recalculer le verdict
                  </button>
                </div>
              </div>

              <div className="fields-grid">
                {Object.entries(extractedFields).map(([key, val]) => (
                  <div key={key} className="field-item">
                    <label className="field-lbl">{key}</label>
                    <input
                      type="text"
                      className="fld-inp field-input-sm"
                      value={val ?? ""}
                      onChange={(e) => handleFieldChange(key, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
