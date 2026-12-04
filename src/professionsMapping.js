// ─── RÉFÉRENTIEL OFFICIEL DES PROFESSIONS EDI ↔ REGTOOLS (EXTRAIT DE L'EXCEL CONFORMITÉ) ─
// Contient :
// - 23 Catégories officielles (REGTOOLS_CATEGORIES)
// - 526 Professions / Sous-Catégories RegTools (REGTOOLS_NOMENCLATURE)
// - 154 Correspondances uniques EDI -> RegTools (EDI_TO_REGTOOLS_MAP, couvrant 157 lignes mappées)
// - 22 Lignes non mappées (orange) conservant leur propre profession (EDI_UNMAPPED_ORANGE)
// Rappel : Salarié, Fonctionnaire, Travailleur indépendant, Profession Libérale, Chef d'Entreprise, Retraité, etc.
// sont des STATUTS professionnels (gérés par getGroupe / seuils G1-G4) et non des professions.

/**
 * Normalise une chaîne pour comparaison robuste (sans accents, majuscules, ponctuation uniforme)
 */
export function normalizeProfessionKey(str = "") {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[’'`]/g, " ")
    .replace(/[^A-Z0-9]+/g, " ")
    .trim();
}

export const REGTOOLS_CATEGORIES = {
  "1": "AGRICULTURE , PECHE ET ENVIRONNEMENT",
  "2": "INDUSTRIE ET PRODUCTION",
  "3": "PRODUCTION, DISTRIBUTION DES EAUX ET D'ENERGIE ( ELECTRICITE,GAZ ET ENERGIES RENOUVELABLES)",
  "4": "ARCHITECTURE ET CONSTRUCTION",
  "5": "FINANCES ET COMMERCE",
  "6": "TRANSPORT ET LOGISTISQUE",
  "7": "HEBERGEMENT ET RESTAURATION",
  "8": "MEDIAS , INFORMATIONS ET COMMUNICATION",
  "9": "TECHNOLOGIES ET INFORMATIQUE",
  "10": "DROIT ET JUSTICE",
  "11": "CONSEIL ET EXPERTISE",
  "12": "SERVICES ET ASSISTANCE",
  "13": "ADMINISTRATION PUBLIQUE",
  "14": "ENSEIGNEMENT ET RECHERCHES",
  "15": "EDITION ET PUBLICATION",
  "16": "SANTE ET MEDICAL",
  "17": "ARTS ET CULTURE",
  "18": "ARTISANAT ET METIERS D'ARTS",
  "19": "SPORTS ET LOISIRS",
  "20": "SOCIAL ET HUMANITAIRE",
  "21": "COSMETIQUE ET BIEN ETRE",
  "22": "ACTIFS PRECAIRES",
  "23": "SANS ACTIVITES PROFESSIONNELLE"
};

export const REGTOOLS_NOMENCLATURE = {
  "1": {
    "1": "Agriculteur",
    "2": "Apiculteur (élevage des abeilles)",
    "3": "Aquaculteur",
    "4": "Botaniste (Spécialiste des plantes)",
    "5": "Chasseur",
    "6": "Climatologue",
    "7": "Conseiller agricole",
    "8": "Conseiller en développement durable",
    "9": "Cultivateur palmiers-dattiers",
    "10": "Écologue (Spécialiste de l'environnement)",
    "11": "Éleveur",
    "12": "Expert en biodiversité",
    "13": "Garde Forestier",
    "14": "Géologue",
    "15": "Hydrologue (Spécialiste de l'eau)",
    "16": "Ingénieur Agricole",
    "17": "Pecheur",
    "18": "Paysagiste (concepteur d'espace vert)",
    "19": "Responsable de ferme",
    "20": "Technicien en agriculture biologique",
    "21": "Technicien en énergies renouvelables",
    "22": "Technicien environnemental",
    "23": "Viticulteur (Producteur de raisins)"
  },
  "2": {
    "1": "Agent Administratif industriel",
    "2": "Agent de sécurité",
    "3": "Agent d'entretien",
    "4": "Automaticien industriel",
    "5": "Cadre administratif industriel",
    "6": "Chef d'équipe industrielle",
    "7": "Chargé d'amélioration continue",
    "8": "Conducteur d'engins",
    "9": "Conducteur de ligne",
    "10": "Concepteur industriel",
    "11": "Contrôleur qualité",
    "12": "Dessinateur industriel",
    "13": "Directeur industriel",
    "14": "Ergonome industriel",
    "15": "Expert en innovation industrielle",
    "16": "Gestionnaire de production",
    "17": "Gestionnaire de stock",
    "18": "Ingénieur de production",
    "19": "Ingénieur méthodes",
    "20": "Ingénieur process",
    "21": "Ingénieur techniques",
    "22": "Ouvrier industriel",
    "23": "Responsable HSE (Hygiène Sécurité Environnement)",
    "24": "Responsable logistique industrielle",
    "25": "Responsable maintenance",
    "26": "Responsable qualité",
    "27": "Technicien bureau d'études",
    "28": "Technicien contrôle",
    "29": "Technicien électromécanique industriel",
    "30": "Technicien de fabrication",
    "31": "Technicien de maintenance",
    "32": "Technicien en robotique industrielle"
  },
  "3": {
    "1": "Agent de relève et de facturation",
    "2": "Auditeur énergétique",
    "3": "Chargé de projet énergétique",
    "4": "Conseiller en économie d'énergie",
    "5": "Conseiller en hydrogène",
    "6": "Conseiller en mobilité électrique",
    "7": "Conseiller en transition énergétique",
    "8": "Concepteur de systèmes énergétiques",
    "9": "Coordinateur énergétique",
    "10": "Expert en efficacité énergétique",
    "11": "Expert en stockage d'énergie",
    "12": "Ingénieur en environnement",
    "13": "Ingénieur solaire",
    "14": "Responsable de la performance énergétique",
    "15": "Responsable développement durable",
    "16": "Responsable de production énergétique",
    "17": "Responsable qualité énergétique",
    "18": "Technicien de centrale électrique",
    "19": "Technicien de maintenance énergétique",
    "20": "Technicien de maintenance hydraulique",
    "21": "Technicien en géothermie",
    "22": "Technicien en traitement et distribution d'eau",
    "23": "Technicien énergies renouvelables",
    "24": "Gestionnaire de réseau électrique",
    "25": "Gestionnaire de stock d'équipement d'eau/d'électricité",
    "26": "Ouvrier d'assainissement",
    "27": "Spécialiste éolien"
  },
  "4": {
    "1": "Architecte",
    "2": "Architecte d'intérieur",
    "3": "Chef de chantier",
    "4": "Chargé d'études techniques",
    "5": "Concepteur en aménagement urbain",
    "6": "Conducteur de travaux",
    "7": "Diagnostiqueur immobilier",
    "8": "Dessinateur projeteur",
    "9": "Electricien Bâtiment",
    "10": "Expert en pathologie du bâtiment",
    "11": "Expert en rénovation",
    "12": "Gérant de patrimoine immobilier",
    "13": "Ingénieur du bâtiment",
    "14": "Ingénieur génie civil",
    "15": "Ouvrier du bâtiment",
    "16": "Plombier - Chauffagiste",
    "17": "Responsable de projet immobilier",
    "18": "Responsable de la sécurité de chantier",
    "19": "Responsable qualité construction",
    "20": "Spécialiste en construction durable",
    "21": "Technicien en bâtiment",
    "22": "Technicien en domotique",
    "23": "Topographe / Géomètre",
    "24": "Urbaniste"
  },
  "5": {
    "1": "Actuaire",
    "2": "Agent d’approvisionnement",
    "3": "Agent immobilier",
    "4": "Agent de change",
    "5": "Analyste financier",
    "6": "Assureur",
    "7": "Auditeur",
    "8": "Banquier",
    "9": "Chargé de clientèle",
    "10": "Commercant d'equipements industriels/Agricole",
    "11": "Commercant de produits non cités ailleurs",
    "12": "Commercant de produits pharmaceutiques",
    "13": "Commercant en alimentation de gros",
    "14": "Commercant en alimentation de détails",
    "15": "Commerçant en équipements informatique",
    "16": "Comptable",
    "17": "Commercial",
    "18": "Controleur de gestion",
    "19": "Courtier en bourse",
    "20": "Directeur financier",
    "21": "Économiste",
    "22": "Gestionnaire de portefeuille",
    "23": "Gestionnaire de risques",
    "24": "Marchand de véhicules",
    "25": "Médiateur d'entreprise",
    "26": "Responsable commercial",
    "27": "Responsable marketing",
    "28": "Responsable marketing digital",
    "29": "Responsable des ventes",
    "30": "Risk manager",
    "31": "Spécialiste en gestion de projet",
    "32": "Propriétaire d'un commerce",
    "33": "Vendeur en ligne"
  },
  "6": {
    "1": "Agent de fret",
    "2": "Agent logistique",
    "3": "Agent maritime",
    "4": "Agent de quai",
    "5": "Capitaine de navire",
    "6": "Chauffeur de taxi",
    "7": "Commissaire de bord",
    "8": "Controleur",
    "9": "Contrôleur aérien",
    "10": "Coordinator de transport",
    "11": "Gestionnaire de parc automobile",
    "12": "Gestionnaire de transport",
    "13": "Manutentionnaire",
    "14": "Mécanicien de matériels de transport",
    "15": "Electricien de matériels de transport",
    "16": "Pilote de ligne",
    "17": "Responsable d'entrepôt",
    "18": "Responsable d'expédition",
    "19": "Responsable d'exploitation transport",
    "20": "Responsable logistique",
    "21": "Tolier de matériels de transport",
    "22": "Transporteur de marchandises",
    "23": "Transporteur de personnes",
    "24": "Transitaire",
    "25": "Technicien de maintenance aéronautique"
  },
  "7": {
    "1": "Agent de réservation",
    "2": "Animateur touristique",
    "3": "Assistant de cuisine",
    "4": "Assistant réceptionniste",
    "5": "Autres employés d'hotel",
    "6": "Barman",
    "7": "Boulanger",
    "8": "Chef de cuisine",
    "9": "Chef de rang",
    "10": "Commis de cuisine",
    "11": "Cuisinier",
    "12": "Directeur de centre de vacances",
    "13": "Directeur de restaurant",
    "14": "Directeur de salle",
    "15": "Gérant de bar",
    "16": "Gérant de camping",
    "17": "Guide touristique",
    "18": "Maître d'hôtel",
    "19": "Manager hôtelier",
    "20": "Pâtissier",
    "21": "Plongeur",
    "22": "Réceptionniste d'hôtel",
    "23": "Responsable de séminaire",
    "24": "Responsable événementiel",
    "25": "Secouriste",
    "26": "Serveur",
    "27": "Steward de restaurant"
  },
  "8": {
    "1": "Analyse médias",
    "2": "Animateur radio",
    "3": "Assistant de production",
    "4": "Attaché de presse",
    "5": "Blogueur professionnel",
    "6": "Cameraman",
    "7": "Chargé des relations publiques",
    "8": "Community manager",
    "9": "Concepteur rédacteur publicitaire",
    "10": "Conseiller en communication",
    "11": "Critique média",
    "12": "Directeur de communication",
    "13": "Graphiste média",
    "14": "Influenceur marketing",
    "15": "Ingénieur en télécommunications",
    "16": "Journaliste",
    "17": "Média planner",
    "18": "Monteur vidéo",
    "19": "Photographe de presse",
    "20": "Podcaster",
    "21": "Producteur TV",
    "22": "Reporter",
    "23": "Rédacteur",
    "24": "Sound designer",
    "25": "Spécialiste en marketing digital",
    "26": "Traducteur média",
    "27": "Technicien de son",
    "28": "Webmaster éditorial"
  },
  "9": {
    "1": "Administrateur réseau",
    "2": "Analyste de sécurité",
    "3": "Analyste informatique",
    "4": "Architecte cloud",
    "5": "Architecte système",
    "7": "Consultant en technologies",
    "8": "Concepteur de jeux vidéo",
    "9": "Concepteur de systèmes embarqués",
    "10": "Data scientist",
    "11": "Développeur blockchain",
    "12": "Développeur full-stack",
    "13": "Développeur mobile",
    "14": "Développeur web",
    "15": "Designer UX/UI",
    "16": "Expert en cybersécurité",
    "17": "Expert en réalité virtuelle",
    "18": "Ingénieur DevOps",
    "19": "Ingénieur logiciel",
    "20": "Intégrateur système",
    "21": "Roboticien",
    "22": "Spécialiste en intelligence artificielle",
    "23": "Technicien de maintenance",
    "24": "Technicien informatique",
    "25": "Webmaster"
  },
  "10": {
    "1": "Arbitre / conciliateur",
    "2": "Assistant juridique",
    "3": "Avocat",
    "4": "Commissaire",
    "5": "Conseiller juridique d'entreprise",
    "6": "Conseiller juridique international",
    "7": "Expert judiciaire",
    "8": "Expert juridique",
    "9": "Greffier",
    "10": "Huissier notaire",
    "11": "Traducteur/Interprete assermenté",
    "12": "Magistrat",
    "13": "Mandataire judiciaire",
    "14": "Médiateur juridique",
    "15": "Notaire",
    "16": "Procureur",
    "17": "Juriste d'entreprise"
  },
  "11": {
    "1": "Auditeur financier",
    "2": "Consultant en communication",
    "3": "Conseiller fiscal/fiscaliste",
    "4": "Conseiller financier",
    "5": "Consultant en développement durable",
    "6": "Consultant en développement personnel",
    "7": "Consultant en innovation",
    "8": "Consultant en management",
    "9": "Consultant en marketing",
    "10": "Consultant en organisation",
    "11": "Consultant en stratégie",
    "12": "Consultant en transformation digitale",
    "13": "Consultant RH",
    "14": "Expert en compliance",
    "15": "Expert-comptable",
    "16": "Expert en gestion des risques",
    "17": "Expert en réglementation",
    "18": "Expert en systèmes d'information"
  },
  "12": {
    "1": "Agent d'accueil",
    "2": "Agent de sécurité",
    "3": "Agent de voyage",
    "4": "Animateur socioculturel",
    "5": "Assistant social",
    "6": "Assistante de direction",
    "7": "Auxiliaire de vie",
    "8": "Caissier",
    "9": "Coach de vie",
    "10": "Concierge",
    "11": "Conseiller en orientation",
    "12": "Coordinateur humanitaire",
    "13": "Éducateur spécialisé",
    "14": "Employé de centre d’appel",
    "15": "Facteur",
    "16": "Femme/Homme de ménage",
    "17": "Gardien",
    "18": "Guide touristique",
    "19": "Livreur",
    "20": "Pompier",
    "21": "Responsable d'un centre culturel",
    "22": "Secouriste",
    "23": "Sophrologue",
    "24": "Steward / Hotesse",
    "25": "Travailleur humanitaire",
    "26": "Moniteur de conduite"
  },
  "13": {
    "1": "Agent Administratif",
    "2": "Ambassadeur/ Représentant Diplomatique",
    "3": "Architecte Urbaniste",
    "4": "Assistant de Service Social",
    "5": "Chargé de Mission en Ministère",
    "6": "Chef Cabinet de gouvernement",
    "7": "Chef de Mission Diplomatique auprès d’une Organisation Internationale",
    "8": "Chercheur en Établissement Public",
    "9": "Comptable Public",
    "10": "Consul Général",
    "11": "Contrôleur des Douanes",
    "12": "Contrôleur des Impôts",
    "13": "Député",
    "14": "Douanier",
    "15": "Directeur de cabinet ministériel",
    "16": "Directeur des Services Techniques",
    "17": "DG d’une Entreprise Publique Stratégique",
    "18": "DG des établissements Publiques",
    "19": "Employé à la présidence",
    "20": "Gouverneur",
    "21": "Inspecteur de la Sécurité Sociale",
    "22": "Inspecteur du Travail",
    "23": "Inspecteur des Finances",
    "24": "Inspecteur sanitaire",
    "25": "Maire",
    "26": "Membre d'un Parti politique",
    "27": "Membre d’une Autorité de contrôle",
    "28": "Membre d’une Autorité de Régulation",
    "29": "Membre d'une Assemblée Nationale des Régions",
    "30": "Militaire",
    "31": "Ministre (Membre du gouvernement)",
    "32": "Officier de la garde nationale",
    "33": "Officier de Police",
    "34": "Procureur de la république",
    "35": "Représentant consulaire à l'étranger",
    "36": "Responsable de sydincats",
    "37": "Responsable d’une Trésorerie Générale",
    "38": "Secrétaire Général d’un Ministère",
    "39": "Secrétaire Général du gouvernement",
    "40": "Technicien de la Fonction Publique",
    "41": "Imam"
  },
  "14": {
    "1": "Animateur culturel",
    "2": "Archiviste",
    "3": "Bibliothécaire",
    "4": "Chercheur scientifique",
    "5": "Chercheur en éducation",
    "6": "Coach éducatif",
    "7": "Concepteur pédagogique",
    "9": "Conseiller pédagogique",
    "10": "Directeur d'Établissement Scolaire / Pré-scolaire",
    "11": "Documentaliste",
    "12": "Formateur professionnel",
    "13": "Instructeur de langue",
    "14": "Instructeur technique",
    "15": "Inspecteur académique",
    "16": "Médiateur scolaire",
    "17": "Pédagogue",
    "18": "Enseignant",
    "19": "Professeur universitaire",
    "22": "Responsable de formation",
    "23": "Responsable éducatif",
    "24": "Surveillant",
    "25": "Tuteur en ligne"
  },
  "15": {
    "1": "Assistant de recherches",
    "2": "Bibliographe",
    "3": "Chargé de communication scientifique",
    "4": "Chargé de diffusion",
    "5": "Chargé de publication",
    "6": "Chef de projet éditorial",
    "7": "Concepteur éditorial",
    "8": "Consultant en publication",
    "9": "Coordinateur de recherche",
    "10": "Développeur de contenu scientifique",
    "11": "Éditeur",
    "12": "Expert en veille documentaire",
    "13": "Gestionnaire de base de données",
    "14": "Graphiste éditorial",
    "15": "Responsable d'édition",
    "16": "Responsable des droits littéraires",
    "17": "Traducteur scientifique",
    "18": "Webmaster éditorial"
  },
  "16": {
    "1": "Aide-Pharmacien",
    "2": "Ambulancier",
    "3": "Anesthésiste",
    "4": "Assistant médical",
    "5": "Chirurgien",
    "6": "Dentiste",
    "7": "Dermatologue",
    "8": "Diététicien",
    "9": "Délégué médical",
    "10": "Infirmier",
    "11": "Kinésithérapeute",
    "12": "Manipulateur radio",
    "13": "Médecin généraliste",
    "14": "Médecin légiste",
    "15": "Médecin spécialiste",
    "16": "Nutritionniste",
    "17": "Orthophoniste",
    "18": "Pharmacien",
    "19": "Pharmacien hospitalier",
    "20": "Radiologue",
    "21": "Responsable de laboratoire",
    "22": "Sage-femme",
    "23": "Technicien biomédical",
    "24": "Technicien de laboratoire",
    "25": "Opticien",
    "26": "Urgentiste",
    "27": "Vétérinaire"
  },
  "17": {
    "1": "Acteur",
    "2": "Animateur culturel",
    "3": "Artiste de cirque",
    "4": "Artiste peintre",
    "5": "Chorégraphe",
    "6": "Compositeur",
    "7": "Concepteur lumière",
    "8": "Conservateur de musée",
    "9": "Designer",
    "10": "Designer sonore",
    "11": "Directeur artistique",
    "12": "Directeur de production",
    "13": "Écrivain",
    "14": "Graphiste",
    "15": "Illustrateur",
    "16": "Musicien",
    "17": "Photographe",
    "18": "Réalisateur",
    "19": "Restaurateur d'art",
    "20": "Sculpteur",
    "21": "Street artiste"
  },
  "18": {
    "1": "Bijoutier",
    "2": "Brodeur",
    "3": "Céramiste",
    "4": "Créateur d’objets en matériaux naturels",
    "5": "Ébéniste",
    "6": "Forgeron",
    "7": "Maroquinier",
    "8": "Mosaïste",
    "9": "Menuisier",
    "10": "Potier",
    "11": "Relieur",
    "12": "Restaurateur d'objets d'art",
    "13": "Sculpteur",
    "14": "Soudeur",
    "15": "Styliste modeliste",
    "16": "Tailleur",
    "17": "Tapissier",
    "18": "Vannier (Artisan objets décoratifs)",
    "19": "Vitrailliste (Maitre Verrier)"
  },
  "19": {
    "1": "Agent sportif",
    "2": "Athlete",
    "3": "Analyste de performance sportive",
    "4": "Animateur de loisirs",
    "5": "Arbitre",
    "6": "Coach de fitness",
    "7": "Coach personnel",
    "8": "Entraîneur sportif",
    "9": "Commentateur sportif",
    "10": "Concepteur d'équipements sportifs",
    "11": "Directeur sportif",
    "12": "Guide de randonnée",
    "13": "Joueur de football",
    "14": "Manager d'équipe sportive",
    "15": "Masseur sportif",
    "16": "Moniteur de sport",
    "17": "Nutritionniste sportif",
    "18": "Physiothérapeute sportif",
    "19": "Préparateur physique",
    "20": "Préventeur des risques sportifs",
    "21": "Professeur d'éducation physique",
    "22": "Psychologue sportif",
    "23": "Responsable de club sportif",
    "24": "Responsable d'équipement sportif",
    "25": "Responsable salle de jeux",
    "26": "Scout de talents",
    "27": "Organisateur d'événements sportifs"
  },
  "20": {
    "1": "Accompagnateur social",
    "2": "Animateur socioculturel",
    "3": "Assistant social",
    "4": "Chargé de développement social",
    "5": "Chargé de mission handicap",
    "6": "Chargé de mission sociale",
    "7": "Conseiller en économie sociale",
    "8": "Conseiller en insertion",
    "9": "Conseiller en insertion professionnelle",
    "10": "Conseiller en protection de l'enfance",
    "11": "Coordinateur humanitaire",
    "12": "Coordonnateur de projet humanitaire",
    "13": "Délégué territorial",
    "14": "Éducateur spécialisé",
    "15": "Gestionnaire d'établissement social",
    "16": "Intervenant social",
    "17": "Médiateur interculturel",
    "18": "Médiateur social",
    "19": "Responsable d'association",
    "20": "Responsable de centre social",
    "21": "Travailleur social"
  },
  "21": {
    "1": "Coach en bien-être",
    "2": "Coiffeur",
    "3": "Conseiller en cosmétique",
    "4": "Conseiller en image",
    "5": "Esthéticienne",
    "6": "Expert en cosmétique",
    "7": "Formateur cosmétique",
    "8": "Maquilleur professionnel",
    "9": "Masseur bien-être",
    "10": "Naturopathe",
    "11": "Parfumeur",
    "12": "Praticien en massage",
    "13": "Prothésiste ongulaire",
    "14": "Réflexologue",
    "15": "Sophrologue"
  },
  "22": {
    "1": "Journalier",
    "2": "Travailleurs informels",
    "3": "Vendeur ambulant",
    "4": "Saisonnier"
  },
  "23": {
    "1": "Élève",
    "2": "Étudiant",
    "3": "Étudiant à l'étranger",
    "4": "Femme/Homme au foyer",
    "5": "Retraité",
    "6": "Sans emploi"
  }
};

export const EDI_TO_REGTOOLS_MAP = {
  "FONCTIONAIRE DE L ETAT": [
    13,
    40,
    "FONCTIONAIRE DE L'ETAT"
  ],
  "EMPLOYE E": [
    13,
    1,
    "EMPLOYE(E)"
  ],
  "INFORMATICIEN": [
    9,
    24,
    "INFORMATICIEN"
  ],
  "CULTIVATEUR": [
    1,
    1,
    "CULTIVATEUR"
  ],
  "MENAGERE": [
    23,
    4,
    "MENAGERE"
  ],
  "SANS PROFESSION": [
    23,
    6,
    "SANS PROFESSION"
  ],
  "HUISSIER NOTAIRE": [
    10,
    10,
    "HUISSIER NOTAIRE"
  ],
  "EXPERT": [
    11,
    15,
    "EXPERT"
  ],
  "AGENT DE VOYAGE": [
    12,
    3,
    "AGENT DE VOYAGE"
  ],
  "AVOCAT HUISSIER NOTAIRE CABINET": [
    10,
    3,
    "AVOCAT-HUISSIER NOTAIRE (CABINET)"
  ],
  "PROPRI GERANT SALLE DE CULT PHYSIQU": [
    5,
    32,
    "PROPRI/GERANT SALLE DE CULT_PHYSIQU"
  ],
  "PROP GERANT CRECHE ECOLE": [
    14,
    10,
    "PROP/GERANT CRECHE-ECOLE"
  ],
  "ESTHETICIENNE INSTITUT": [
    21,
    5,
    "ESTHETICIENNE (INSTITUT)"
  ],
  "PHARMACIEN": [
    16,
    18,
    "PHARMACIEN"
  ],
  "PROP GERANT LABORATOIRE D ANALYSE": [
    16,
    21,
    "PROP/GERANT LABORATOIRE D'ANALYSE"
  ],
  "PROP GERANT SALLE DE JEUX": [
    19,
    25,
    "PROP/GERANT SALLE DE JEUX"
  ],
  "PROP GERANT SALLE D EXPOSITION": [
    12,
    21,
    "PROP/GERANT SALLE D'EXPOSITION"
  ],
  "PROP GERANT SALLE DE SPECTA FETES": [
    5,
    32,
    "PROP/GERANT SALLE DE SPECTA/ FETES"
  ],
  "DENTISTE CABINET": [
    16,
    6,
    "DENTISTE (CABINET)"
  ],
  "MEDECIN CABINET": [
    16,
    13,
    "MEDECIN (CABINET)"
  ],
  "ARTISAN BIJOUTIER": [
    18,
    1,
    "ARTISAN BIJOUTIER"
  ],
  "BOTTIER ARTISAN": [
    18,
    7,
    "BOTTIER (ARTISAN)"
  ],
  "COUTURIER ET TAILLEUR": [
    18,
    15,
    "COUTURIER ET TAILLEUR"
  ],
  "FORGERON": [
    18,
    6,
    "FORGERON"
  ],
  "LAVERIE SELF SERVICE": [
    5,
    32,
    "LAVERIE SELF SERVICE"
  ],
  "LIBRAIRIE SAUF MANUSC LIV RARE PRE": [
    5,
    32,
    "LIBRAIRIE(sauf manusc,liv rare/pre)"
  ],
  "AGENT D ASSURANCES": [
    5,
    6,
    "AGENT D'ASSURANCES"
  ],
  "EMPLOYE DE BANQUE": [
    5,
    8,
    "EMPLOYE DE BANQUE"
  ],
  "ARTISTE PEINTRE": [
    17,
    4,
    "ARTISTE-PEINTRE"
  ],
  "ASSISTANTE SOCIALE": [
    12,
    5,
    "ASSISTANTE SOCIALE"
  ],
  "CARRELEUR": [
    4,
    15,
    "CARRELEUR"
  ],
  "CHAUFFEUR": [
    6,
    23,
    "CHAUFFEUR"
  ],
  "ARCHITECTES DEPLACE 20000 KMS AN": [
    4,
    1,
    "ARCHITECTES (DEPLACE < 20000 KMS/AN"
  ],
  "AVOCAT": [
    10,
    3,
    "AVOCAT"
  ],
  "CHAUFFEUR DE TAXI": [
    6,
    6,
    "CHAUFFEUR DE TAXI"
  ],
  "CHEFS D ATELIER SANS EMPL OUTI DANG": [
    2,
    22,
    "CHEFS D'ATELIER SANS EMPL OUTI DANG"
  ],
  "CHIRURGIEN": [
    16,
    5,
    "CHIRURGIEN"
  ],
  "COIFFEUR": [
    21,
    2,
    "COIFFEUR"
  ],
  "COMPTABLE": [
    5,
    16,
    "COMPTABLE"
  ],
  "CONDUCTEUR D AUTOBUS": [
    6,
    23,
    "CONDUCTEUR D'AUTOBUS"
  ],
  "CONDUCTEUR DE TRAVAUX": [
    4,
    3,
    "CONDUCTEUR DE TRAVAUX"
  ],
  "CONFISEUR": [
    7,
    20,
    "CONFISEUR"
  ],
  "CREMIER": [
    7,
    20,
    "CREMIER"
  ],
  "CUISINIER E": [
    7,
    11,
    "CUISINIER(E)"
  ],
  "DELEGUE MEDICAL": [
    16,
    9,
    "DELEGUE MEDICAL"
  ],
  "DACTYLO": [
    12,
    6,
    "DACTYLO"
  ],
  "DIPLOMATE": [
    13,
    2,
    "DIPLOMATE"
  ],
  "DOCKER": [
    6,
    4,
    "DOCKER"
  ],
  "EBENISTE": [
    18,
    5,
    "EBENISTE"
  ],
  "ENTRAINEUR DE FOOT BALL": [
    19,
    7,
    "ENTRAINEUR DE FOOT BALL"
  ],
  "ELECTRICIEN": [
    6,
    15,
    "ELECTRICIEN"
  ],
  "ETUDIANT DEPLACEMENT A L ETRANGER": [
    23,
    3,
    "ETUDIANT (DEPLACEMENT A L'ETRANGER)"
  ],
  "FACTEUR": [
    12,
    15,
    "FACTEUR"
  ],
  "FOURREUR": [
    18,
    15,
    "FOURREUR"
  ],
  "FRAISEUR": [
    2,
    30,
    "FRAISEUR"
  ],
  "GARCON DE CAFE": [
    7,
    26,
    "GARCON DE CAFE"
  ],
  "GARAGISTE": [
    6,
    14,
    "GARAGISTE"
  ],
  "IMPRIMEUR": [
    15,
    15,
    "IMPRIMEUR"
  ],
  "INFIRMIER E": [
    16,
    10,
    "INFIRMIER(E)"
  ],
  "INGENIEUR D ETUDE": [
    4,
    4,
    "INGENIEUR D'ETUDE"
  ],
  "INGENIEUR PARTI AUX TRAV SANS EMP D": [
    4,
    13,
    "INGENIEUR PARTI AUX TRAV SANS EMP D"
  ],
  "INSPECTEUR D ASSURANCE": [
    13,
    27,
    "INSPECTEUR D'ASSURANCE"
  ],
  "JOUEUR DE FOOT BALL": [
    19,
    13,
    "JOUEUR DE FOOT BALL"
  ],
  "INSTITUTEUR": [
    14,
    18,
    "INSTITUTEUR"
  ],
  "KINESITHERAPEUTE": [
    16,
    11,
    "KINESITHERAPEUTE"
  ],
  "LIBRAIRE": [
    5,
    32,
    "LIBRAIRE"
  ],
  "MACON": [
    4,
    15,
    "MACON"
  ],
  "MAGASINIER": [
    2,
    17,
    "MAGASINIER"
  ],
  "MAGISTRAT": [
    10,
    12,
    "MAGISTRAT"
  ],
  "MANUTENTIONNAIRES SANS MANIPU HABIT": [
    6,
    13,
    "MANUTENTIONNAIRES SANS MANIPU HABIT"
  ],
  "MECANICIEN": [
    6,
    14,
    "MECANICIEN"
  ],
  "MENUISIER": [
    18,
    9,
    "MENUISIER"
  ],
  "MODISTE": [
    18,
    15,
    "MODISTE"
  ],
  "NOTAIRE": [
    10,
    15,
    "NOTAIRE"
  ],
  "PATISSIER": [
    7,
    20,
    "PATISSIER"
  ],
  "PEINTRE EN BATIMENT": [
    4,
    15,
    "PEINTRE EN BATIMENT"
  ],
  "PILOTE": [
    6,
    16,
    "PILOTE"
  ],
  "PLOMBIER": [
    4,
    16,
    "PLOMBIER"
  ],
  "PRESTIDIGITATEUR": [
    17,
    3,
    "PRESTIDIGITATEUR"
  ],
  "SOUDEUR": [
    18,
    14,
    "SOUDEUR"
  ],
  "TECHNICIEN D INSTALLATION D ANTENNE": [
    4,
    21,
    "TECHNICIEN D'INSTALLATION D'ANTENNE"
  ],
  "TERRASSIER": [
    4,
    15,
    "TERRASSIER"
  ],
  "VENDEUSE VENDEUR": [
    5,
    17,
    "VENDEUSE,VENDEUR"
  ],
  "VITRIER": [
    18,
    19,
    "VITRIER"
  ],
  "RETRAITE": [
    23,
    5,
    "RETRAITE"
  ],
  "OPTICIEN": [
    16,
    25,
    "OPTICIEN"
  ],
  "LABORANTIN": [
    16,
    23,
    "LABORANTIN"
  ],
  "ANIMATEUR SPORTIF": [
    19,
    4,
    "ANIMATEUR SPORTIF"
  ],
  "PECHEUR": [
    1,
    17,
    "PECHEUR"
  ],
  "TRANSITAIRE": [
    6,
    24,
    "TRANSITAIRE"
  ],
  "ARMATEUR": [
    6,
    4,
    "ARMATEUR"
  ],
  "PRESIDENT DE SYNDIC": [
    13,
    36,
    "PRESIDENT DE SYNDIC"
  ],
  "PROPRIETAIRE GERANT DE MAG COMMERCI": [
    5,
    32,
    "PROPRIETAIRE/GERANT DE MAG COMMERCI"
  ],
  "INGENIEUR": [
    4,
    13,
    "Ingenieur"
  ],
  "DECLARANT EN DOUANE": [
    13,
    14,
    "Declarant en douane"
  ],
  "JOURNALIER": [
    22,
    1,
    "journalier"
  ],
  "CHEF ETAT OU GOUVERNEMENT OU MEMBRE": [
    13,
    31,
    "Chef etat ou gouvernement ou membre"
  ],
  "MEMBRE D UN PARLEMENT": [
    13,
    13,
    "Membre d'un Parlement"
  ],
  "MEMBRE COUR CONTITUTIONNELLE HAUT J": [
    10,
    12,
    "Membre cour contitutionnelle/haut j"
  ],
  "MEMBRE INSTANCE CONSTITUTIONNELLE": [
    10,
    12,
    "Membre instance constitutionnelle"
  ],
  "OFFICIER MILITAIRE SUPERIEUR": [
    13,
    30,
    "Officier Militaire superieur"
  ],
  "AMBASSADEUR CHARGE AFFAIRES OU CONS": [
    13,
    2,
    "Ambassadeur charge affaires ou cons"
  ],
  "MEMBRE ORGANES DIRECTION AUTORITES": [
    13,
    28,
    "Membre organes direction autorites"
  ],
  "MEMBRE ORGANE ADMIN DIR CONTROLE": [
    13,
    27,
    "Membre organe admin dir controle"
  ],
  "MEMBRE ORGANES DIR INSTI INTERNATIO": [
    13,
    7,
    "Membre organes dir insti internatio"
  ],
  "HAUT RESPONSABLE D UN PARTI POLITIQUE": [
    13,
    26,
    "Haut responsable d'un parti politique"
  ],
  "MEMBRE ORGANES DIRC ORGA SYND PATRO": [
    13,
    36,
    "Membre organes dirc orga synd/patro"
  ],
  "CENTRE D APPEL": [
    12,
    14,
    "CENTRE D'APPEL"
  ],
  "CONSULTANT": [
    11,
    4,
    "CONSULTANT"
  ],
  "TOPOGRAPHE": [
    4,
    23,
    "TOPOGRAPHE"
  ],
  "ATTACHE D ADMINISTRATION": [
    13,
    1,
    "ATTACHE D ADMINISTRATION"
  ],
  "EMPLOYE D HOTEL": [
    7,
    5,
    "EMPLOYE D HOTEL"
  ],
  "DIRECTEUR ECOLE PRIVEE": [
    14,
    10,
    "DIRECTEUR ECOLE PRIVEE"
  ],
  "TOLIER": [
    6,
    21,
    "TOLIER"
  ],
  "RESPONSABLE EN COMMUNICATION": [
    8,
    10,
    "RESPONSABLE EN COMMUNICATION"
  ],
  "COMMERCIAL": [
    5,
    17,
    "COMMERCIAL"
  ],
  "PROFESSEUR DE SPORT": [
    14,
    18,
    "PROFESSEUR DE SPORT"
  ],
  "DIRECTEUR QUALITE": [
    2,
    26,
    "DIRECTEUR QUALITE"
  ],
  "DIRECTEUR FINANCIER": [
    5,
    20,
    "DIRECTEUR FINANCIER"
  ],
  "TECHNICIEN": [
    2,
    31,
    "TECHNICIEN"
  ],
  "AGENT IMMOBILIER": [
    5,
    3,
    "AGENT IMMOBILIER"
  ],
  "PHOTOGRAPHE": [
    17,
    17,
    "PHOTOGRAPHE"
  ],
  "PRESSE": [
    8,
    4,
    "PRESSE"
  ],
  "DIRECTEUR GEN HOTEL": [
    7,
    18,
    "DIRECTEUR GEN HOTEL"
  ],
  "DIRECTEUR ECOLE": [
    14,
    10,
    "DIRECTEUR ECOLE"
  ],
  "DIRECTEUR LYCEE": [
    14,
    10,
    "DIRECTEUR LYCEE"
  ],
  "DIRECTEUR": [
    5,
    20,
    "DIRECTEUR"
  ],
  "BOULANGER": [
    7,
    7,
    "BOULANGER"
  ],
  "CAMERAMEN TELEVISION": [
    8,
    6,
    "Cameramen Télévision"
  ],
  "SAGE FEMME": [
    16,
    22,
    "SAGE FEMME"
  ],
  "HOTESSE DE L AIR": [
    12,
    24,
    "HOTESSE DE L'AIR"
  ],
  "SURVEILLANT E": [
    14,
    24,
    "SURVEILLANT(E)"
  ],
  "AGENT D ACCUEIL": [
    12,
    1,
    "AGENT D'ACCUEIL"
  ],
  "AGRICULTEUR": [
    1,
    1,
    "Agriculteur"
  ],
  "PROPRIETAIRE CENTRE CULTUREL": [
    12,
    21,
    "Proprietaire Centre Culturel"
  ],
  "VETERINAIRE": [
    16,
    27,
    "VETERINAIRE"
  ],
  "AIDE PHARMACIEN": [
    16,
    1,
    "AIDE PHARMACIEN"
  ],
  "PROTHESISTE": [
    16,
    6,
    "PROTHESISTE"
  ],
  "MANDATAIRE JUDICIAIRE": [
    10,
    13,
    "MANDATAIRE JUDICIAIRE"
  ],
  "DIRECTEUR COMMERCIAL": [
    5,
    26,
    "Directeur Commercial"
  ],
  "TAPICIER": [
    18,
    17,
    "TAPICIER"
  ],
  "NUTRITIONNISTE": [
    16,
    16,
    "NUTRITIONNISTE"
  ],
  "AUTO ECOLE": [
    14,
    14,
    "AUTO-ECOLE"
  ],
  "ANESTHESISTE": [
    16,
    3,
    "Anesthesiste"
  ],
  "TECHNICIEN SUPERIEUR SANTE": [
    16,
    23,
    "Technicien Supérieur Sante"
  ],
  "MUSICIEN": [
    17,
    16,
    "MUSICIEN"
  ],
  "ORTHOPTISTE": [
    16,
    4,
    "ORTHOPTISTE"
  ],
  "PROFESSEUR DES LYCEES ET COLLEGES": [
    14,
    18,
    "PROFESSEUR DES LYCEES ET COLLEGES"
  ],
  "PROFESSEUR UNIVERSITAIRE": [
    14,
    19,
    "PROFESSEUR UNIVERSITAIRE"
  ],
  "COMMERCANT": [
    5,
    32,
    "COMMERCANT"
  ],
  "AGENT DE LA GARDE NATIONALE": [
    13,
    32,
    "AGENT DE LA GARDE NATIONALE"
  ],
  "MILITAIRE": [
    13,
    30,
    "MILITAIRE"
  ],
  "ELEVE": [
    23,
    1,
    "ELEVE"
  ],
  "ETUDIANT E": [
    23,
    2,
    "ETUDIANT(E)"
  ]
};

export const EDI_UNMAPPED_ORANGE = {
  "ADMINISTRATEUR DE SOCIETE": {
    "source": "ADMINISTRATEUR DE SOCIETE",
    "humanLabel": "administrateur de société"
  },
  "CHEFS D ATELIER AVEC UTILI OUT DANG": {
    "source": "CHEFS D'ATELIER AVEC UTILI OUT DANG",
    "humanLabel": "chef d'atelier"
  },
  "EMPLOYE DE BUREAU": {
    "source": "EMPLOYE DE BUREAU",
    "humanLabel": "employé de bureau"
  },
  "INGENIEUR PART AUX TRAV AVEC EMP DA": {
    "source": "INGENIEUR PART AUX TRAV AVEC EMP DA",
    "humanLabel": "ingénieur"
  },
  "MANUTENTIONNAIRE AVEC MANIPU HABITU": {
    "source": "MANUTENTIONNAIRE AVEC MANIPU HABITU",
    "humanLabel": "manutentionnaire"
  },
  "OUVREUSE DE CINEMA": {
    "source": "OUVREUSE DE CINEMA",
    "humanLabel": "ouvreuse de cinéma"
  },
  "VOYAGEUR": {
    "source": "VOYAGEUR",
    "humanLabel": "voyageur"
  },
  "LABORATOIRE D ANALYSE": {
    "source": "LABORATOIRE D'ANALYSE",
    "humanLabel": "laboratoire d'analyse"
  },
  "SOCIETE PRIVEE": {
    "source": "SOCIETE PRIVEE",
    "humanLabel": "société privée"
  },
  "EMPLOYE A L ETRANGER": {
    "source": "EMPLOYE A L ETRANGER",
    "humanLabel": "employé à l'étranger"
  },
  "GERANT SOCIETE": {
    "source": "GERANT SOCIETE",
    "humanLabel": "gérant de société"
  },
  "CADRE SUPERIEUR": {
    "source": "CADRE SUPERIEUR",
    "humanLabel": "cadre supérieur"
  },
  "ARTISAN": {
    "source": "ARTISAN",
    "humanLabel": "artisan"
  },
  "COMMUNE": {
    "source": "COMMUNE",
    "humanLabel": "commune"
  },
  "MUNICIPALITE": {
    "source": "MUNICIPALITE",
    "humanLabel": "municipalité"
  },
  "ASSOCIATION": {
    "source": "ASSOCIATION",
    "humanLabel": "association"
  },
  "ADMINISTRATEUR": {
    "source": "Administrateur",
    "humanLabel": "administrateur"
  },
  "LOCATION DE VOITURE": {
    "source": "LOCATION DE VOITURE",
    "humanLabel": "loueur de voitures"
  },
  "STEWARD": {
    "source": "STEWARD",
    "humanLabel": "steward"
  },
  "CHEF SERVICES": {
    "source": "CHEF SERVICES",
    "humanLabel": "chef de service"
  },
  "CHEF DE GROUPE": {
    "source": "CHEF DE GROUPE",
    "humanLabel": "chef de groupe"
  },
  "ENTREPRENEUR": {
    "source": "ENTREPRENEUR",
    "humanLabel": "entrepreneur"
  }
};

// Index inverse normalisé des 526 professions RegTools (lorsque LIB_PROF vient déjà de RegTools)
const REGTOOLS_NORM_INDEX = (() => {
  const idx = new Map();
  for (const [catStr, subMap] of Object.entries(REGTOOLS_NOMENCLATURE)) {
    const cat = Number(catStr);
    for (const [subStr, label] of Object.entries(subMap)) {
      const k = normalizeProfessionKey(label);
      if (k && !idx.has(k)) idx.set(k, [cat, Number(subStr), label]);
    }
  }
  return idx;
})();

/**
 * Déduit un éventuel statut AML ("faible" | "moyen" | "retraite" | "eleve" | null)
 */
export function inferGroupFromStatusLabel(label = "") {
  const n = normalizeProfessionKey(label);
  if (!n) return null;
  if (n === "G1" || n === "GROUPE 1" || n === "FAIBLE") return "faible";
  if (n === "G2" || n === "GROUPE 2" || n === "MOYEN") return "moyen";
  if (n === "G3" || n === "GROUPE 3" || n === "RETRAITE") return "retraite";
  if (n === "G4" || n === "GROUPE 4" || n === "ELEVE" || n === "ELEVEE") return "eleve";

  if (
    n.includes("TRAVAILLEUR INDEP") ||
    n.includes("INDEPENDANT") ||
    n.includes("SANS PROF") ||
    n.includes("SANS EMPLOI") ||
    n.includes("ETUDIANT") ||
    n.includes("ELEVE") ||
    n.includes("CHOMEUR") ||
    n.includes("INACTIF") ||
    n.includes("AU FOYER") ||
    n.includes("MENAGERE")
  ) {
    return "faible";
  }
  if (n.includes("RETRAIT") || n.includes("PENSION")) {
    return "retraite";
  }
  if (
    n.includes("CHEF D ENTREPRISE") ||
    n.includes("CHEF ENTREPRISE") ||
    n.includes("DIRIGEANT") ||
    n.includes("GERANT") ||
    n.includes("PDG") ||
    n.includes("PROFESSION LIBERALE") ||
    n.includes("PROF LIB") ||
    n === "PM" ||
    n.includes("PERSONNE MORALE")
  ) {
    return "eleve";
  }
  if (n.includes("SALARI") || n.includes("FONCTIONNAIRE")) {
    return "moyen";
  }
  return null;
}

const IMPLIED_GROUPE_BY_TARGET = [
  { match: (k) => k === "AVOCAT" || k.includes("HUISSIER") || k.includes("NOTAIRE") || k.includes("MEDECIN") || k.includes("DENTISTE") || k.includes("PHARMACIEN") || k.includes("ARCHITECTE") || k.includes("EXPERT COMPTABLE") || k.includes("VETERINAIRE"), grp: "eleve" },
  { match: (k) => k === "ELEVE" || k === "ETUDIANT" || k === "SANS EMPLOI" || k.includes("AU FOYER") || k.includes("SANS PROF"), grp: "faible" },
  { match: (k) => k.includes("RETRAIT"), grp: "retraite" }
];

function inferFallbackGroupe(rawSource = "", targetLabel = "") {
  const n1 = normalizeProfessionKey(targetLabel);
  const n2 = normalizeProfessionKey(rawSource);
  for (const r of IMPLIED_GROUPE_BY_TARGET) {
    if ((n1 && r.match(n1)) || (n2 && r.match(n2))) return r.grp;
  }
  return null;
}

/**
 * Formate un libellé officiel RegTools pour qu'il sonne fluide et humain dans une phrase de clôture
 * (ex: "Directeur d'Établissement Scolaire / Pré-scolaire" -> "directeur d'établissement scolaire")
 */
export function humanizeRegToolsLabel(targetLabel = "", rawSource = "") {
  const t = String(targetLabel || "").trim();
  if (!t) return humanizeRawProfession(rawSource);

  const nSrc = normalizeProfessionKey(rawSource);
  const nTgt = normalizeProfessionKey(t);

  if (nTgt === "FEMME HOMME AU FOYER") {
    return nSrc.includes("HOMME") ? "homme au foyer" : "femme au foyer";
  }
  if (nTgt === "STEWARD HOTESSE") {
    return nSrc.includes("HOTESSE") ? "hôtesse de l'air" : "steward";
  }
  if (nTgt === "AMBASSADEUR REPRESENTANT DIPLOMATIQUE") {
    return nSrc.includes("DIPLOMATE") ? "diplomate" : "ambassadeur";
  }
  if (nTgt === "TOPOGRAPHE GEOMETRE") {
    return nSrc.includes("GEOMETRE") ? "géomètre" : "topographe";
  }

  let clean = t
    .replace(/\s*\([^)]*\)/g, " ")
    .replace(/\s*\/\s*[^/]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // Garder le "E" majuscule éventuel en minuscule fluide dans une phrase
  clean = clean.toLowerCase();
  if (nSrc.startsWith("AVOCAT")) return "avocat";
  return clean;
}

const ACCENT_REPAIRS = [
  [/\bfonctionaire\b/gi, "fonctionnaire"],
  [/\bgeneral(?:e)?\b/gi, "général"],
  [/\bmedecin\b/gi, "médecin"],
  [/\bingenieu?r\b/gi, "ingénieur"],
  [/\bretraite\b/gi, "retraité"],
  [/\betudiant\b/gi, "étudiant"],
  [/\beleve\b/gi, "élève"],
  [/\bsalarie\b/gi, "salarié"],
  [/\bemploye\b/gi, "employé"],
  [/\bcommercant\b/gi, "commerçant"],
  [/\bgerant\b/gi, "gérant"],
  [/\bveterinaire\b/gi, "vétérinaire"],
  [/\bgeometre\b/gi, "géomètre"],
  [/\bkinesitherapeute\b/gi, "kinésithérapeute"],
  [/\bsecretaire\b/gi, "secrétaire"],
  [/\belectricien\b/gi, "électricien"],
  [/\bmecanicien\b/gi, "mécanicien"],
  [/\bdelegue\b/gi, "délégué"],
  [/\bliberale\b/gi, "libérale"],
  [/\bindependant\b/gi, "indépendant"],
  [/\bcontroleur\b/gi, "contrôleur"],
  [/\bsociete\b/gi, "société"]
];

/**
 * Nettoie un libellé brut inconnu (hors table EDI) pour rester naturel et bref
 */
export function humanizeRawProfession(raw = "") {
  let s = String(raw || "").trim();
  if (!s) return "salarié";

  const exactAcronym = s.replace(/\s*\([^)]*\)/g, "").trim();
  if (["PDG", "DG", "PM", "ONG"].includes(exactAcronym.toUpperCase())) {
    return exactAcronym.toUpperCase();
  }

  s = s.replace(/\s*\([^)]*\)/g, " ").trim();
  s = s.replace(/\s+(?:AVEC|PART\s+AUX|ou|et)\s+.*$/i, "").trim();
  if (s.includes("/")) s = s.split("/")[0].trim();
  if (s.includes(",")) s = s.split(",")[0].trim();
  if (s.includes("-") && !/chef d|sous-|aide-|vice-|expert-comptable|auto-entrepreneur/i.test(s)) {
    const firstPart = s.split("-")[0].trim();
    if (firstPart.length >= 4) s = firstPart;
  }

  s = s
    .replace(/\b(NOTA|GEN|PUB|DIV|AUT|IND|ETAB|SOC|ATEL|ADMIN|COM|TECH|SPEC|GEN\.?)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  for (const [regex, repl] of ACCENT_REPAIRS) {
    s = s.replace(regex, repl);
  }
  s = s.replace(/\bsurveillant générale\b/i, "surveillant général");
  return s || "salarié";
}

function findPrefixMatchKey(normSource, keys) {
  if (!normSource || normSource.length < 12) return null;
  // Préférer d'abord les correspondances où l'entrée brute est préfixe de la clé complète EDI (troncature 20 car.)
  const candidates = keys
    .filter(k => k.length >= 12 && (k.startsWith(normSource) || normSource.startsWith(k)))
    .sort((a, b) => b.length - a.length);
  return candidates.length === 1 ? candidates[0] : (candidates[0] && normSource.length >= 16 ? candidates[0] : candidates[0] || null);
}

/**
 * Résout une profession EDI / RegTools brute vers :
 * - sa Catégorie RegTools (1..23) & Sous-Catégorie officielle (sur 526 professions)
 * - son libellé humain épuré pour la Raison de clôture (ex: "avocat", "gestionnaire de stock")
 */
export function resolveProfessionInfo(rawProf = "", cProf = "") {
  const sourceStr = String(rawProf || "").trim();
  const normSource = normalizeProfessionKey(sourceStr);
  const normCProf = String(cProf || "").trim();

  if (normSource) {
    // 1. Correspondance exacte dans les 157 entrées EDI -> RegTools
    let ediEntry = EDI_TO_REGTOOLS_MAP[normSource];
    let matchMode = ediEntry ? "edi_exact" : null;

    // 2. Tolérance troncature EDI à 20 caractères (ex: "AVOCAT-HUISSIER NOTA" -> "AVOCAT HUISSIER NOTAIRE CABINET")
    if (!ediEntry && normSource.length >= 12) {
      const matchedKey = findPrefixMatchKey(normSource, Object.keys(EDI_TO_REGTOOLS_MAP));
      if (matchedKey) {
        ediEntry = EDI_TO_REGTOOLS_MAP[matchedKey];
        matchMode = "edi_prefix";
      }
    }

    if (ediEntry) {
      const [cat, subCat, originalEdiLabel] = ediEntry;
      const targetLabel = REGTOOLS_NOMENCLATURE[cat]?.[subCat] || originalEdiLabel;
      return {
        raw: sourceStr,
        cProf: normCProf,
        foundMapped: true,
        isOrangeUnmapped: false,
        matchMode,
        categorieCode: cat,
        categorieLabel: REGTOOLS_CATEGORIES[cat] || null,
        sousCategorieCode: subCat,
        regToolsActivity: targetLabel,
        humanLabel: humanizeRegToolsLabel(targetLabel, sourceStr),
        groupe: inferFallbackGroupe(sourceStr, targetLabel)
      };
    }

    // 3. Lignes orange (non mappées dans l'Excel) -> laisser avec leur propre profession nettoyée
    let orangeEntry = EDI_UNMAPPED_ORANGE[normSource];
    if (!orangeEntry && normSource.length >= 12) {
      const matchedOrangeKey = findPrefixMatchKey(normSource, Object.keys(EDI_UNMAPPED_ORANGE));
      if (matchedOrangeKey) orangeEntry = EDI_UNMAPPED_ORANGE[matchedOrangeKey];
    }
    if (orangeEntry) {
      return {
        raw: sourceStr,
        cProf: normCProf,
        foundMapped: false,
        isOrangeUnmapped: true,
        matchMode: "edi_orange_original",
        categorieCode: null,
        categorieLabel: null,
        sousCategorieCode: null,
        regToolsActivity: orangeEntry.source,
        humanLabel: orangeEntry.humanLabel,
        groupe: inferFallbackGroupe(sourceStr, "")
      };
    }

    // 4. Si LIB_PROF correspond déjà directement à une des 526 professions de la Nomenclature Conformité RegTools
    const regDirect = REGTOOLS_NORM_INDEX.get(normSource);
    if (regDirect) {
      const [cat, subCat, label] = regDirect;
      return {
        raw: sourceStr,
        cProf: normCProf,
        foundMapped: true,
        isOrangeUnmapped: false,
        matchMode: "regtools_direct",
        categorieCode: cat,
        categorieLabel: REGTOOLS_CATEGORIES[cat] || null,
        sousCategorieCode: subCat,
        regToolsActivity: label,
        humanLabel: humanizeRegToolsLabel(label, sourceStr),
        groupe: inferFallbackGroupe(sourceStr, label)
      };
    }
  }

  // 5. Nettoyage linguistique intelligent par défaut (ex: "SURVEILLANT GENERALE" -> "surveillant général")
  return {
    raw: sourceStr,
    cProf: normCProf,
    foundMapped: false,
    isOrangeUnmapped: false,
    matchMode: "fallback_clean",
    categorieCode: null,
    categorieLabel: null,
    sousCategorieCode: null,
    regToolsActivity: null,
    humanLabel: humanizeRawProfession(sourceStr),
    groupe: inferFallbackGroupe(sourceStr, "")
  };
}
