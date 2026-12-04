# Revue Constructive et Pistes d'Amélioration des 13 Scénarios LCB-FT (RegTools)

**Cadre réglementaire :** Loi organique n°2015-26 (modifiée par la loi n°2019-09), Règlement CGA n°2019-02 et lignes directrices de la CTAF.  
**Objet du document :** Présenter une lecture équilibrée du dispositif actuel des 13 scénarios de surveillance LCB-FT dans RegTools — en soulignant ses atouts, ses quelques points de friction opérationnels observés à l'usage et des pistes concrètes d'évolution sans remettre en cause l'architecture réglementaire existante.

---

## 1. Points forts du dispositif actuel

Le socle actuel des 13 scénarios repose sur une base réglementaire solide et cohérente avec les attentes du CGA et de la CTAF :

- **Couverture complète des deux grands univers métiers :** séparation claire entre les contrats **Non-Vie / IRDS** (`Auto/Irds`) et les opérations **Vie / Épargne / Capitalisation** (`vie encaissement` / `vie decaissement`).
- **Segmentation par profil socio-économique et risque client :** application de seuils gradués selon les **4 statuts professionnels (G1 à G4)** et selon le profil de risque (**RM/RF** vs **Risque Élevé `RE`**).
- **Double approche règles de seuils + comportements atypiques :** prise en compte à la fois des montants (capitaux, primes, espèces, rachats) et des comportements suspects (rachats précoces, changements fréquents de bénéficiaires, avances répétées, multi-souscriptions, lien GAFI).
- **Traçabilité d'audit complète :** lien direct avec les champs opérationnels (`N_CLIENT`, `C_PROF`/`LIB_PROF`, `statutProfessionnel`, `max_cap`, `PRIME_ENCAIS`, `M`, `source_system`, `modification_type`).

---

## 2. Définition des groupes de statuts professionnels (G1 à G4) et niveaux de risque

Dans RegTools, les seuils des scénarios chiffrés (`SCEN_01`, `SCEN_02`, `SCEN_03`, `SCEN_08`, `SCEN_11`, `SCEN_12`) sont calibrés selon **4 groupes de statuts professionnels (`G1` à `G4`)** et deux niveaux de risque client (**`RM/RF`** : Risque Normal / Modéré / Faible, et **`RE`** : Risque Élevé) :

| Groupe | Statuts professionnels rattachés | Capitaux (`S01` / `S11`) `RM/RF` \| `RE` | Primes (`S02` / `S12`) `RM/RF` \| `RE` | Rachat Vie (`S03`) `RM/RF` \| `RE` | Capital Habitation (`S08`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **G1** (`groupe1`) | **Élève, Étudiant, Sans profession, Travailleur indépendant** | 50 000 DT \| 30 000 DT | 1 000 DT \| 400 DT | 20 000 DT \| 10 000 DT | 400 000 DT |
| **G2** (`groupe2`) | **Salarié, Fonctionnaire** *(catégorie appliquée par défaut si statut hors G1/G3/G4)* | 150 000 DT \| 80 000 DT | 2 500 DT \| 1 000 DT | 30 000 DT \| 15 000 DT | 800 000 DT |
| **G3** (`groupe3`) | **Retraité** | 200 000 DT \| 160 000 DT | 3 000 DT \| 2 000 DT | 50 000 DT \| 30 000 DT | 400 000 DT *(repli)* |
| **G4** (`groupe4`) | **Chef d'Entreprise, Profession Libérale** *(Médecin, Docteur, Avocat, Pharmacien, Architecte, Notaire, Expert)*, **Personne Morale (`PM`)** | 500 000 DT \| 200 000 DT | 6 000 DT \| 3 000 DT | 100 000 DT \| 50 000 DT | 1 000 000 DT |

> **Précision métier :** G1, G2, G3 et G4 représentent des **statuts socio-économiques** (capacité financière présumée) et non les intitulés détaillés des professions. Un salarié (`G2`) ou un avocat (`G4`) aura ainsi des seuils différents d'un travailleur indépendant (`G1`), tandis que son activité exacte provient de la nomenclature RegTools.

---

## 3. Commentaire détaillé par scénario & pistes d'amélioration

### Famille A — Scénarios Non-Vie / IRDS basés sur les seuils (`SCEN_01`, `SCEN_02`, `SCEN_08`)

#### `SCEN_01` — Somme des capitaux assurés supérieure au seuil (Non-Vie)
- **Seuils actuels :** 50 000 DT (G1), 150 000 DT (G2), 200 000 DT (G3), 500 000 DT (G4) — réduits pour les profils `RE`.
- **Pertinence LCB-FT :** Permet de repérer une disproportion entre la valeur des biens garantis et la capacité économique supposée du souscripteur, ou un cumul multi-contrats élevé.
- **Limites observées en pratique :**
  - En assurance Non-Vie (notamment **Habitation `C_BR = B`**, **RC `C_BR = R`** ou **Risques Techniques `Q`**), `max_cap` reflète un **plafond forfaitaire de garantie en cas de sinistre** et non un flux financier versé par le client. Un contrat Habitation avec une prime annuelle modique (55 à 80 DT) affiche couramment un `max_cap` de 80 000 à 240 000 DT, générant mécaniquement de nombreuses alertes de faux positifs.
- **Pistes d'amélioration :**
  - Conserver le seuil réglementaire tel quel, mais **filtrer la priorité de traitement** en croisant `max_cap` avec la **prime réellement encaissée (`PRIME_ENCAIS`)** : une alerte `SCEN_01` avec faible prime (< 400 DT) et statut cohérent peut passer en clôture assistée (Niveau 1), tandis que `max_cap` élevé + prime élevée + profil incohérent / `RE` passe en investigation prioritaire.
  - Exclure ou relever les seuils pour les garanties forfaitaires standards de type RC obligatoire / pack habitation lorsqu'aucun autre indicateur n'est actif.

#### `SCEN_08` — Capital multirisques habitation incohérent avec le profil
- **Seuils actuels :** 400 000 DT (G1), 800 000 DT (G2), 1 000 000 DT (G4).
- **Pertinence LCB-FT :** Cible utilement les patrimoines immobiliers hors norme par rapport au statut déclaré.
- **Limites observées en pratique :**
  - Lorsque le capital d'un contrat Habitation dépasse ces seuils, **`SCEN_01` et `SCEN_08` peuvent se déclencher simultanément** sur la même variable (`max_cap`), créant un doublon de revue pour l'analyste.
  - Par ailleurs, les sous-règles actuelles couvrent G1, G2 et G4 sans ligne dédiée explicite pour G3 (Retraité), rattaché par défaut au seuil de repli.
- **Pistes d'amélioration :**
  - Distinguer clairement les périmètres entre `SCEN_01` et `SCEN_08` (par exemple traiter les contrats Habitation `C_BR = B` principalement sous `SCEN_08` ou les dédupliquer en interface) et ajouter un seuil explicite pour G3 (Retraité).

#### `SCEN_02` — Prime Non-Vie supérieure au seuil
- **Seuils actuels :** 1 000 DT (G1), 2 500 DT (G2), 3 000 DT (G3), 6 000 DT (G4) — abaissés en `RE`.
- **Pertinence LCB-FT :** Indicateur plus probant que `SCEN_01` sur le plan financier, car il mesure une **sortie d'argent réelle** (prime acquittée).
- **Limites observées en pratique :**
  - En branche **Automobile (`C_BR = A`)**, le renchérissement du prix des véhicules rend le seuil de **2 500 DT (G2)** facile à franchir sur une assurance **Tous Risques** ordinaire pour un salarié ou cadre, même avec un financement bancaire / leasing régulier.
- **Pistes d'amélioration :**
  - Croiser systématiquement la prime avec le **ratio `PRIME_ENCAIS / VAL_VENTE`** et le **mode de paiement (`M`)** : en Auto, une prime de 3 000 à 5 000 DT réglée par chèque/virement sur un véhicule de 100 000–130 000 DT est tarifairement normale ; en revanche, une prime élevée pour une faible valeur vénale ou payée en espèces exige une vigilance renforcée.

---

### Famille B — Paiement en espèces (`SCEN_10`)

#### `SCEN_10` — Paiement en espèces > 5 000 DT (`M = 1`)
- **Pertinence LCB-FT :** Scénario réglementaire central (Article 13 de la Loi n°2015-26). Indispensable et clair.
- **Limites observées en pratique :**
  - La règle contrôle actuellement **chaque quittance prise isolément** (> 5 000 DT). Elle ne capte pas à elle seule le **fractionnement (« smurfing »)** : plusieurs encaissements en espèces de 4 000 à 4 900 DT effectués sur le même `N_CLIENT` ou la même police à quelques jours d'intervalle.
- **Pistes d'amélioration :**
  - Ajouter un contrôle de **cumul glissant en espèces par `N_CLIENT`** (sur 7, 15 ou 30 jours) pour détecter les sommes cumulées dépassant 5 000 DT.
  - Maintenir le croisement avec le statut socio-professionnel : un règlement > 5 000 DT cash pour un profil sans revenu (`Étudiant`, `Sans profession`, `Ménagère`) constitue d'emblée un marqueur fort (Niveau 3 DS), alors qu'un règlement ponctuel d'une profession libérale ou commerciale reste à apprécier au cas par cas.

---

### Famille C — Scénarios Vie / Épargne & Comportementaux (`SCEN_03`, `SCEN_05`, `SCEN_06`, `SCEN_07`, `SCEN_09`, `SCEN_11`, `SCEN_12`, `SCEN_13`)

C'est la **famille la plus stratégique sur le plan LCB-FT**, car les contrats d'épargne et de capitalisation permettent d'injecter puis de récupérer des liquidités via le circuit assurantiel.

#### `SCEN_03` — Rachat Vie supérieur au seuil
- **Pertinence LCB-FT :** Essentiel pour suivre les sorties de capitaux significatives.
- **Points d'attention relevés :**
  - Un contrôle de cohérence dans le paramétrage montre une **coquille typographique isolée** sur la règle G2 Risque Élevé (`15 000 000` millimes = 15 000 DT, mais affiché `150 000 DT` dans le seuil DT — déjà aligné à 15 000 DT dans le référentiel corrigé).
  - Un rachat important sur un **contrat ancien (> 5 ans)** alimenté par prélèvements bancaires et versé sur le compte du souscripteur présente un risque faible, contrairement à un rachat sur contrat récent ou vers un compte tiers.
- **Pistes d'amélioration :**
  - Pondérer l'alerte par l'**ancienneté du contrat** et la **concordance payeur / bénéficiaire du RIB de rachat**.

#### `SCEN_05` (Augmentation de capital Vie), `SCEN_11` (Capital terme Vie) & `SCEN_12` (Primes cumulées Vie)
- **Pertinence LCB-FT :** Très bonne pertinence patrimoniale, notamment pour repérer des versements libres massifs ou une accélération brutale de l'effort d'épargne (`SCEN_05` ratio x2 ou x1,25 en `RE`).
- **Pistes d'amélioration :**
  - Calculer l'évolution des primes sur une fenêtre annuelle glissante par rapport aux revenus/statut déclarés à l'entrée en relation (KYC initial), et distinguer les contrats collectifs/entreprise des versements individuels libres.

#### `SCEN_06` — Rachat total ou partiel précoce (< 90 jours)
- **Pertinence LCB-FT :** **Indicateur majeur** (typologie classique de recyclage : versement suivi d'une demande rapide de remboursement pour obtenir un virement bancaire de la compagnie d'assurances).
- **Pistes d'amélioration :**
  - Vérifier systématiquement la **provenance des fonds initiaux** (espèces ou chèque de tiers) et l'identité du destinataire du virement de sortie.
  - Envisager un palier d'attention supplémentaire entre 90 et 180 jours lorsque le montant initial était élevé ou réglé en espèces.

#### `SCEN_07` — Changements fréquents de bénéficiaire (≥ 3)
- **Pertinence LCB-FT :** **Très pertinent** pour repérer les cessions déguisées ou prête-noms.
- **Pistes d'amélioration :**
  - Enrichir la piste d'audit en qualifiant le **lien de parenté** entre l'assuré et les bénéficiaires successifs (un changement motivé par un mariage ou une naissance diffère fortement de désignations répétées vers des tiers sans lien familial).

#### `SCEN_09` — Souscriptions multiples Vie (≥ 3 contrats en ≤ 3 ans)
- **Pertinence LCB-FT :** Utile pour capter le saucissonnage contractuel destiné à rester sous les seuils unitaires `SCEN_11` / `SCEN_12`.
- **Pistes d'amélioration :**
  - Évaluer **l'encours cumulé consolidé** sur l'ensemble des polices du souscripteur (et non seulement leur nombre), et vérifier s'il y a fragmentation sur plusieurs agences.

#### `SCEN_13` — Avance sur contrat Vie (> 80 % des primes, < 6 mois, ou > 2 fois en 12 mois)
- **Pertinence LCB-FT :** **Indicateur très pertinent**, complémentaire de `SCEN_06` (utilisation du mécanisme d'avance pour mobiliser rapidement des fonds sans clôturer le contrat).
- **Pistes d'amélioration :**
  - Surveiller le **taux de remboursement effectif** des avances successives : une avance non remboursée suivie d'un rachat net confirme un schéma d'extraction rapide de liquidités.

---

### Famille D — Risque géographique et sanctions (`SCEN_04`)

#### `SCEN_04` — Client ressortissant d'un pays sous surveillance (liste GAFI)
- **Pertinence LCB-FT :** Exigence réglementaire incontournable (vigilance renforcée, Règlement CGA n°2019-02).
- **Limites observées en pratique :**
  - Le critère basé uniquement sur la **nationalité** déclenche des alertes sur des personnes résidant, travaillant et fiscalisées de longue date en Tunisie pour des polices standards de faible montant (Auto / Habitation).
  - La **liste des pays GAFI évolue plusieurs fois par an** (sorties et ajouts lors des plénières GAFI), nécessitant une mise à jour régulière.
- **Pistes d'amélioration :**
  - Distinguer dans le moteur **nationalité** vs **pays de résidence / source des fonds / pays de destination du virement**.
  - Mettre en place une mise à jour périodique centralisée de la table `PAYS_RISQUE_ELEVE` alignée sur les communiqués officiels du GAFI / CTAF.

---

## 4. Qualité des données & Référentiels : un levier majeur d'amélioration

L'efficacité des 13 scénarios dépend directement de la qualité des données entrantes :

1. **Séparation claire entre Statut (`G1–G4`) et Profession (`Nomenclature Conformité`) :**
   - Les statuts (`Salarié`, `Fonctionnaire`, `Travailleur indépendant`, `Profession Libérale`, `Chef d'Entreprise`, `Retraité`, `Étudiant`, `Élève`, `Sans Profession`) déterminent les **seuils** (`G1` à `G4`).
   - Les professions mappées depuis les libellés EDI (`181` libellés source vers **23 catégories / 526 sous-catégories RegTools**) permettent d'évaluer la cohérence économique réelle du contrat (ex. `AVOCAT-HUISSIER NOTA` → `Avocat`, `MAGASINIER` → `Gestionnaire de stock`).
   - **Action suggérée côté EDI :** compléter progressivement le code RegTools pour les **24 lignes actuellement non mappées** (ex. `ADMINISTRATEUR DE SOCIETE`, `GERANT SOCIETE`, `EMPLOYE DE BUREAU`, `CADRE SUPERIEUR`) et corriger la numérotation dupliquée `6.10` (`Déclarant en douane` / `Coordinator de transport`) dans la table Nomenclature.
2. **Scoring gradué à 3 niveaux en sortie (déjà intégré en surcouche) :**
   - Conserver les 13 scénarios inchangés pour le déclenchement réglementaire, mais hiérarchiser le traitement opérationnel en **Niveau 1 (Clôture assistée)**, **Niveau 2 (Investigation documentaire)** et **Niveau 3 (`🔴 DS Recommandée` sur faisceau d'indices concordants)**.

---

## 5. Synthèse de la feuille de route recommandée

| Horizon | Action recommandée | Impact opérationnel attendu |
| :--- | :--- | :--- |
| **Court terme** | Utiliser systématiquement le **filtre à 3 niveaux** (Clôture / Investigation / DS) et le mapping EDI → RegTools | Réduction forte du temps de traitement des faux positifs tout en sécurisant les vrais cas de soupçon fort |
| **Court terme** | Compléter les 24 libellés EDI non mappés et actualiser la liste pays GAFI | Moins d'interventions manuelles et meilleure précision des notes KYC |
| **Moyen terme** | Ajouter la détection de **fractionnement en espèces (`SCEN_10` glissant 7–30 j)** et le ratio **`PRIME / VAL_VENTE`** | Détection du *smurfing* et meilleure pertinence sur `SCEN_02` Auto |
| **Moyen terme** | Dédupliquer l'affichage `SCEN_01` / `SCEN_08` sur l'Habitation et croiser `SCEN_06`/`SCEN_03` avec l'ancienneté et le RIB payeur/bénéficiaire | Vue analyste épurée et ciblage précis des rachats atypiques |
