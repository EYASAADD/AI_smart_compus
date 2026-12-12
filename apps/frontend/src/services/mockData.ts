import type { Formation, Application, InterviewSlot, Interview, User, Campaign, Conversation } from '../types'

export const INITIAL_FORMATIONS: Formation[] = [
  {
    id: 1,
    institution: 'IIT',
    titre: 'Cycle ingénieur en informatique',
    niveau: 'Cycle ingénieur · Bac +5',
    diplome: 'Cycle ingénieur',
    domaine: 'Informatique & digital',
    description: 'Conception logicielle avancée, architecture cloud, systèmes distribués et intelligence artificielle.',
    descriptionDetaillee:
      "Le cycle ingénieur en informatique de l'Institut International de Technologie (IIT) prépare des ingénieurs concepteurs de haut niveau capables de piloter des projets technologiques complexes. Le cursus allie excellence académique, projets industriels et certifications internationales.",
    dureeAns: 3,
    modalite: 'Présentiel · Temps plein',
    placesDisponibles: 45,
    debouches: [
      'Architecte logiciel & cloud',
      'Ingénieur intelligence artificielle / Machine Learning',
      'Lead Developer Full-Stack',
      'Consultant en transformation numérique',
      'Chef de projet IT'
    ],
    programme: [
      { semestre: 'Semestre 1', modules: ['Algorithmique avancée', 'Architecture des systèmes', 'Bases de données NoSQL', 'Génie logiciel & UML', 'Anglais professionnel'] },
      { semestre: 'Semestre 2', modules: ['Développement Web & Mobile', 'Réseaux & Sécurité', 'Méthodes Agiles & DevOps', 'Mathématiques appliquées à l’IA', 'Projet intégré'] },
      { semestre: 'Semestre 3', modules: ['Machine Learning & Deep Learning', 'Microservices & Cloud Computing', 'Cybersécurité opérationnelle', 'Management de projet IT'] },
      { semestre: 'Semestre 4', modules: ['Big Data & Streaming', 'Systèmes distribués & IoT', 'Stage ingénieur (4 mois)'] },
      { semestre: 'Semestre 5 & 6', modules: ['Spécialisation (IA / Cloud / Cyber)', 'Projet de Fin d’Études (PFE en entreprise - 6 mois)'] }
    ],
    conditions: {
      prerequis: ['Baccalauréat scientifique ou technique', 'Validation de 2 années d’études supérieures (Classes prépas, Licence scientifique ou équivalent)'],
      diplomesRequis: ['Licence en informatique / mathématiques / physique', 'Concours national d’entrée aux écoles d’ingénieurs', 'Diplôme de technicien supérieur avec mention'],
      piecesRequises: [
        'Pièce d’identité officielle en cours de validité',
        'Relevés de notes des 2 dernières années universitaires',
        'Copie du Baccalauréat et dernier diplôme obtenu',
        'Curriculum Vitae à jour',
        'Lettre de motivation argumentée'
      ],
      processus: [
        'Dépôt du dossier de candidature en ligne',
        'Étude de la recevabilité académique par la commission',
        'Entretien technique et de motivation (présentiel ou visio)',
        'Décision d’admission définitive sous 5 jours ouvrés'
      ]
    },
    tarifs: {
      fraisInscription: 450,
      fraisScolariteAnnuel: 6800,
      devise: 'TND',
      modalitesPaiement: ['Paiement comptant (-5%)', 'Paiement en 3 échéances par semestre', 'Mensualisation sur 9 mois'],
      boursesDisponibles: ['Bourse au mérite pour mentions Très Bien', 'Bourse d’excellence partenariat industriel IIT', 'Réduction fratrie (-10%)']
    }
  },
  {
    id: 2,
    institution: 'ISB',
    titre: 'Licence en sciences de gestion',
    niveau: 'Licence · Bac +3',
    diplome: 'Licence',
    domaine: 'Gestion & management',
    description: 'Fondations solides en management stratégique, comptabilité, finance d’entreprise et marketing.',
    descriptionDetaillee:
      "La Licence en Sciences de Gestion de l’International School of Business (ISB) forme des managers polyvalents capables d'évoluer dans un environnement économique mondialisé. Elle intègre des cas pratiques d'entreprises, du mentorat et des séminaires d'entrepreneuriat.",
    dureeAns: 3,
    modalite: 'Présentiel · Temps plein',
    placesDisponibles: 60,
    debouches: [
      'Assistant contrôleur de gestion',
      'Chargé de clientèle banque & assurance',
      'Responsable commercial junior',
      'Gestionnaire des ressources humaines',
      'Poursuite en Master Spécialisé'
    ],
    programme: [
      { semestre: 'Semestre 1 & 2', modules: ['Comptabilité générale', 'Microéconomie & Macroéconomie', 'Principes de management', 'Statistiques descriptives', 'Business English'] },
      { semestre: 'Semestre 3 & 4', modules: ['Gestion financière', 'Marketing stratégique', 'Droit des affaires', 'Systèmes d’information de gestion', 'Stage d’initiation'] },
      { semestre: 'Semestre 5 & 6', modules: ['Audit & Contrôle de gestion', 'Stratégie d’entreprise', 'Management international', 'Projet de fin d’études'] }
    ],
    conditions: {
      prerequis: ['Baccalauréat Économie & Gestion, Sciences expérimentales, Mathématiques ou Lettres'],
      diplomesRequis: ['Baccalauréat tunisien ou baccalauréat étranger reconnu équivalent'],
      piecesRequises: [
        'Pièce d’identité ou passeport',
        'Attestation et relevé de notes du Baccalauréat',
        'Photo d’identité récente',
        'Fiche de vœux et questionnaire d’intérêt'
      ],
      processus: [
        'Inscription en ligne sur le portail SmartCampus AI',
        'Évaluation du dossier scolaire',
        'Entretien d’orientation et de motivation',
        'Confirmation d’inscription'
      ]
    },
    tarifs: {
      fraisInscription: 350,
      fraisScolariteAnnuel: 4800,
      devise: 'TND',
      modalitesPaiement: ['Paiement annuel', 'Paiement par trimestre (3 tranches)', 'Facilités bancaires conventionnées'],
      boursesDisponibles: ['Bourse d’encouragement aux bacheliers avec mention', 'Bourse sociale sur critères de revenus']
    }
  },
  {
    id: 3,
    institution: 'IIT',
    titre: 'Licence en informatique',
    niveau: 'Licence · Bac +3',
    diplome: 'Licence',
    domaine: 'Informatique & digital',
    description: 'Les fondations essentielles de la programmation, des bases de données et des infrastructures réseaux.',
    descriptionDetaillee:
      "La Licence en Informatique de l'IIT offre un socle technique robuste. Les étudiants maîtrisent les langages clés (Python, Java, C++, TypeScript), la conception web moderne et l'administration des systèmes Linux et réseaux.",
    dureeAns: 3,
    modalite: 'Présentiel · Temps plein',
    placesDisponibles: 50,
    debouches: [
      'Développeur d’applications web & mobiles',
      'Administrateur systèmes et réseaux junior',
      'Technicien support et sécurité IT',
      'Poursuite en Cycle d’Ingénieur IIT ou Master'
    ],
    programme: [
      { semestre: 'Semestre 1', modules: ['Algorithmique et langages C/Python', 'Architecture des ordinateurs', 'Mathématiques pour l’informatique', 'Bureautique avancée'] },
      { semestre: 'Semestre 2', modules: ['Structures de données', 'Programmation Web (HTML/CSS/JS)', 'Systèmes d’exploitation Unix', 'Anglais technique'] },
      { semestre: 'Semestre 3 & 4', modules: ['POO Java', 'Bases de données relationnelles SQL', 'Réseaux informatiques Cisco', 'Projet pratique'] },
      { semestre: 'Semestre 5 & 6', modules: ['Frameworks modernes (React/Node.js)', 'Introduction à la cybersécurité', 'Stage de fin d’études'] }
    ],
    conditions: {
      prerequis: ['Baccalauréat Mathématiques, Sciences Expérimentales, Informatique ou Technique'],
      diplomesRequis: ['Baccalauréat reconnu par le Ministère de l’Enseignement Supérieur'],
      piecesRequises: [
        'Copie certifiée conforme du Baccalauréat',
        'Relevé de notes du Baccalauréat',
        'Extrait de naissance ou pièce d’identité',
        '2 photos d’identité'
      ],
      processus: [
        'Soumission du dossier dématérialisé',
        'Test d’évaluation de logique et entretien',
        'Validation par le jury pédagogique'
      ]
    },
    tarifs: {
      fraisInscription: 350,
      fraisScolariteAnnuel: 5200,
      devise: 'TND',
      modalitesPaiement: ['Paiement comptant (-3%)', 'Paiement semestriel ou trimestriel'],
      boursesDisponibles: ['Bourse d’excellence NAU pour majors de promotion']
    }
  },
  {
    id: 4,
    institution: 'ISB',
    titre: 'Master en business analytics',
    niveau: 'Master · Bac +5',
    diplome: 'Master',
    domaine: 'Gestion & management',
    description: 'Exploitation des données massives, modélisation prédictive et aide à la décision stratégique.',
    descriptionDetaillee:
      "Ce master professionnel novateur de l’ISB fait le pont entre la science des données et la stratégie d’entreprise. Il apprend à transformer des volumes complexes de données en insights opérationnels pour la haute direction.",
    dureeAns: 2,
    modalite: 'Présentiel · Temps partiel possible',
    placesDisponibles: 30,
    debouches: [
      'Data Analyst / Business Analyst',
      'Consultant en Business Intelligence',
      'Responsable pilotage de la performance',
      'Chef de projet Data Marketing'
    ],
    programme: [
      { semestre: 'Semestre 1', modules: ['Data Mining & Modélisation statistique', 'Outils BI (Power BI, Tableau)', 'Python pour la Business Data', 'Management de la performance'] },
      { semestre: 'Semestre 2', modules: ['Machine Learning pour les décideurs', 'SQL avancé & Data Warehousing', 'Marketing digital & Web Analytics', 'Éthique des données & RGPD'] },
      { semestre: 'Semestre 3', modules: ['Stratégie axée sur les données', 'Cas réels d’entreprises et Datathon', 'Gestion agile de projets data'] },
      { semestre: 'Semestre 4', modules: ['Stage professionnel de fin d’études (6 mois) et mémoire de Master'] }
    ],
    conditions: {
      prerequis: ['Licence en Gestion, Économie, Informatique de gestion, Mathématiques appliquées ou diplôme équivalent (Bac+3)'],
      diplomesRequis: ['Diplôme de Licence (180 crédits ECTS) avec relevés de notes complets'],
      piecesRequises: [
        'Diplôme de Licence et relevés de notes universitaires',
        'CV détaillé démontrant l’intérêt pour l’analyse de données',
        'Lettre d’intention professionnelle',
        'Une lettre de recommandation académique ou professionnelle'
      ],
      processus: [
        'Candidature en ligne sur la plateforme SmartCampus AI',
        'Présélection sur dossier par la direction du Master',
        'Entretien individuel avec étude d’un mini-cas pratique'
      ]
    },
    tarifs: {
      fraisInscription: 400,
      fraisScolariteAnnuel: 6200,
      devise: 'TND',
      modalitesPaiement: ['Paiement annuel', 'Paiement en 4 échéances'],
      boursesDisponibles: ['Bourses partenariats entreprises partenaires ISB']
    }
  },
  {
    id: 5,
    institution: 'IIT',
    titre: 'Cycle ingénieur en génie industriel',
    niveau: 'Cycle ingénieur · Bac +5',
    diplome: 'Cycle ingénieur',
    domaine: 'Ingénierie',
    description: 'Optimisation des chaînes de production, logistique avancée, lean management et industrie 4.0.',
    descriptionDetaillee:
      "Le programme forme des ingénieurs aptes à concevoir, modéliser, gérer et optimiser des systèmes de production et logistiques complexes intégrant les principes de l’usine du futur et de la transition écologique.",
    dureeAns: 3,
    modalite: 'Présentiel · Temps plein',
    placesDisponibles: 35,
    debouches: [
      'Ingénieur méthodes et industrialisation',
      'Responsable Supply Chain & Logistique',
      'Consultant Lean Management & Qualité',
      'Directeur d’usine / Directeur de production'
    ],
    programme: [
      { semestre: 'Semestre 1', modules: ['Gestion de production & GPAO', 'Recherche opérationnelle', 'Résistance des matériaux', 'Thermodynamique industrielle'] },
      { semestre: 'Semestre 2', modules: ['Lean Manufacturing & 6 Sigma', 'Supply Chain Management', 'Automatismes & robotique industrielle', 'Gestion de la qualité'] },
      { semestre: 'Semestre 3 & 4', modules: ['Industrie 4.0 & Jumeaux numériques', 'Maintenance prédictive', 'Énergie & durabilité industrielle', 'Stage ingénieur'] },
      { semestre: 'Semestre 5 & 6', modules: ['Management industriel', 'Projet de Fin d’Études en milieu industriel'] }
    ],
    conditions: {
      prerequis: ['Validation de 2 années d’études scientifiques/techniques (Prépas, Licence technique, BTS/DUT avec passerelle)'],
      diplomesRequis: ['Licence en génie mécanique/électrique/industriel ou admis aux concours nationaux'],
      piecesRequises: [
        'Dossier scolaire complet des 2 années post-bac',
        'Pièce d’identité',
        'Projet personnel ou attestation de stage',
        'CV'
      ],
      processus: ['Examen de conformité du dossier', 'Entretien technique', 'Décision d’admissibilité']
    },
    tarifs: {
      fraisInscription: 450,
      fraisScolariteAnnuel: 6800,
      devise: 'TND',
      modalitesPaiement: ['Comptant (-5%)', 'Paiement trimestriel'],
      boursesDisponibles: ['Bourse au mérite IIT Industrie']
    }
  },
  {
    id: 6,
    institution: 'ISB',
    titre: 'Master en finance',
    niveau: 'Master · Bac +5',
    diplome: 'Master',
    domaine: 'Gestion & management',
    description: 'Ingénierie financière, marchés de capitaux, audit financier international et gestion de portefeuille.',
    descriptionDetaillee:
      "Une formation d’élite conçue avec des professionnels des marchés financiers, cabinets d’audit et banques d’investissement pour préparer aux métiers stratégiques de la finance moderne.",
    dureeAns: 2,
    modalite: 'Présentiel · Temps plein',
    placesDisponibles: 35,
    debouches: [
      'Analyste financier / Corporate Finance',
      'Auditeur financier en cabinet d’audit (Big Four)',
      'Gestionnaire de portefeuille / Trader junior',
      'Directeur Administratif et Financier (DAF) adjoint'
    ],
    programme: [
      { semestre: 'Semestre 1', modules: ['Analyse financière approfondie', 'Mathématiques financières', 'Normes IFRS & Consolidation', 'Droit financier'] },
      { semestre: 'Semestre 2', modules: ['Évaluation d’entreprises & M&A', 'Marchés financiers & Produits dérivés', 'Gestion des risques financiers', 'Fintech & Blockchain'] },
      { semestre: 'Semestre 3', modules: ['Audit interne et gouvernance', 'Fiscalité internationale', 'Modélisation financière sous Excel/VBA'] },
      { semestre: 'Semestre 4', modules: ['Stage de fin d’études et soutenance de mémoire professionnel'] }
    ],
    conditions: {
      prerequis: ['Licence en Finance, Comptabilité, Économie, Gestion ou diplôme scientifique équivalent'],
      diplomesRequis: ['Diplôme universitaire de niveau Bac+3 avec mention'],
      piecesRequises: [
        'Relevés de notes des 3 années de Licence',
        'Diplôme du Baccalauréat et de Licence',
        'CV et lettre de motivation',
        'Certifications linguistiques le cas échéant'
      ],
      processus: ['Sélection académique sur dossier', 'Entretien individuel avec le comité pédagogique']
    },
    tarifs: {
      fraisInscription: 400,
      fraisScolariteAnnuel: 6000,
      devise: 'TND',
      modalitesPaiement: ['Paiement semestriel', 'Paiement trimestriel'],
      boursesDisponibles: ['Bourse d’excellence finance ISB']
    }
  }
]

export const INITIAL_APPLICATIONS: Application[] = [
  {
    id: 'SC-2027-0142',
    candidatId: 'usr-candidat-1',
    candidatNom: 'Ben Ali',
    candidatPrenom: 'Amira',
    candidatEmail: 'amira.benali@exemple.com',
    candidatTelephone: '+216 20 000 142',
    dateNaissance: '2004-09-18',
    nationalite: 'Tunisienne',
    adresse: 'Avenue Habib Bourguiba, Sfax',
    ville: 'Sfax',
    pays: 'Tunisie',
    dernierDiplome: 'Baccalauréat Mathématiques (Mention Très Bien)',
    etablissementOrigine: 'Lycée Pilote de Sfax',
    moyenneDerniereAnnee: 16.45,
    formationId: 1,
    formationTitre: 'Cycle ingénieur en informatique',
    institution: 'IIT',
    statut: 'SOUMISE',
    dateCreation: '2026-11-10T10:30:00Z',
    dateMiseAJour: '2026-11-13T16:15:00Z',
    consentementRgpd: true,
    dateConsentement: '2026-11-13T16:15:00Z',
    scoreDossier: 88,
    documents: [
      { id: 'doc-1', nom: 'Pièce d’identité', type: 'PDF', taille: '1.2 Mo', dateUpload: '2026-11-10', statut: 'VALIDE', url: '#' },
      { id: 'doc-2', nom: 'Relevés de notes', type: 'PDF', taille: '2.4 Mo', dateUpload: '2026-11-10', statut: 'VALIDE', url: '#' },
      { id: 'doc-3', nom: 'Photo d’identité', type: 'JPG', taille: '0.8 Mo', dateUpload: '2026-11-11', statut: 'VALIDE', url: '#' },
      { id: 'doc-4', nom: 'Dernier diplôme', type: 'PDF', taille: '1.8 Mo', dateUpload: '2026-11-13', statut: 'VALIDE', url: '#' }
    ],
    notesInternes: [
      { auteur: 'Sarra Mansour', date: '2026-11-14T09:00:00Z', texte: 'Excellent dossier académique. Relevés très solides en maths et algo.' }
    ]
  },
  {
    id: 'SC-2027-0165',
    candidatId: 'usr-candidat-2',
    candidatNom: 'Trabelsi',
    candidatPrenom: 'Youssef',
    candidatEmail: 'youssef.trabelsi@exemple.com',
    candidatTelephone: '+216 20 000 186',
    dateNaissance: '2003-05-12',
    nationalite: 'Tunisienne',
    adresse: 'Route de Soukra km 3, Sfax',
    ville: 'Sfax',
    pays: 'Tunisie',
    dernierDiplome: 'Classes Préparatoires MP',
    etablissementOrigine: 'Institut Préparatoire aux Études d’Ingénieurs',
    moyenneDerniereAnnee: 15.13,
    formationId: 1,
    formationTitre: 'Cycle ingénieur en informatique',
    institution: 'IIT',
    statut: 'EN_COURS',
    dateCreation: '2026-11-12T14:20:00Z',
    dateMiseAJour: '2026-11-14T11:00:00Z',
    consentementRgpd: true,
    dateConsentement: '2026-11-12T14:20:00Z',
    scoreDossier: 84,
    documents: [
      { id: 'doc-10', nom: 'Pièce d’identité', type: 'PDF', taille: '1.1 Mo', dateUpload: '2026-11-12', statut: 'VALIDE', url: '#' },
      { id: 'doc-11', nom: 'Relevés de notes Prépa', type: 'PDF', taille: '3.1 Mo', dateUpload: '2026-11-12', statut: 'VALIDE', url: '#' },
      { id: 'doc-12', nom: 'Photo d’identité', type: 'JPG', taille: '0.6 Mo', dateUpload: '2026-11-12', statut: 'VALIDE', url: '#' },
      { id: 'doc-13', nom: 'Attestation d’admissibilité', type: 'PDF', taille: '0.9 Mo', dateUpload: '2026-11-12', statut: 'VALIDE', url: '#' }
    ],
    notesInternes: [
      { auteur: 'Dr. Ahmed Fakhfakh', date: '2026-11-14T10:30:00Z', texte: 'Candidat admissible à l’entretien technique d’orientation.' }
    ]
  },
  {
    id: 'SC-2027-0129',
    candidatId: 'usr-candidat-3',
    candidatNom: 'Mansour',
    candidatPrenom: 'Lina',
    candidatEmail: 'lina.mansour@exemple.com',
    candidatTelephone: '+216 22 111 222',
    dateNaissance: '2005-02-28',
    nationalite: 'Tunisienne',
    adresse: 'Route Gremda, Sfax',
    ville: 'Sfax',
    pays: 'Tunisie',
    dernierDiplome: 'Baccalauréat Économie & Gestion',
    etablissementOrigine: 'Lycée Majida Boulila',
    moyenneDerniereAnnee: 14.8,
    formationId: 2,
    formationTitre: 'Licence en sciences de gestion',
    institution: 'ISB',
    statut: 'EN_COURS',
    dateCreation: '2026-11-12T09:15:00Z',
    dateMiseAJour: '2026-11-13T14:00:00Z',
    consentementRgpd: true,
    dateConsentement: '2026-11-12T09:15:00Z',
    scoreDossier: 79,
    documents: [
      { id: 'doc-20', nom: 'Pièce d’identité', type: 'PDF', taille: '1.4 Mo', dateUpload: '2026-11-12', statut: 'VALIDE', url: '#' },
      { id: 'doc-21', nom: 'Baccalauréat et relevé', type: 'PDF', taille: '2.0 Mo', dateUpload: '2026-11-12', statut: 'VALIDE', url: '#' },
      { id: 'doc-22', nom: 'Photo d’identité', type: 'JPG', taille: '0.7 Mo', dateUpload: '2026-11-12', statut: 'VALIDE', url: '#' }
    ]
  },
  {
    id: 'SC-2027-0144',
    candidatId: 'usr-candidat-4',
    candidatNom: 'Ben Salem',
    candidatPrenom: 'Adam',
    candidatEmail: 'adam.bensalem@exemple.com',
    candidatTelephone: '+216 24 333 444',
    dateNaissance: '2004-11-04',
    nationalite: 'Tunisienne',
    adresse: 'Route de Tunis km 4, Sfax',
    ville: 'Sfax',
    pays: 'Tunisie',
    dernierDiplome: 'Baccalauréat Sciences de l’informatique',
    etablissementOrigine: 'Lycée 15 Novembre 1955',
    moyenneDerniereAnnee: 13.2,
    formationId: 3,
    formationTitre: 'Licence en informatique',
    institution: 'IIT',
    statut: 'INCOMPLET',
    dateCreation: '2026-11-11T16:00:00Z',
    dateMiseAJour: '2026-11-12T08:30:00Z',
    consentementRgpd: true,
    dateConsentement: '2026-11-11T16:00:00Z',
    scoreDossier: 65,
    documents: [
      { id: 'doc-30', nom: 'Pièce d’identité', type: 'PDF', taille: '0.9 Mo', dateUpload: '2026-11-11', statut: 'VALIDE', url: '#' },
      { id: 'doc-31', nom: 'Photo d’identité', type: 'JPG', taille: '0.8 Mo', dateUpload: '2026-11-11', statut: 'VALIDE', url: '#' }
    ],
    notesInternes: [
      { auteur: 'Sarra Mansour', date: '2026-11-12T11:20:00Z', texte: 'Relevé de notes officiel du Baccalauréat manquant.' }
    ]
  },
  {
    id: 'SC-2027-0093',
    candidatId: 'usr-candidat-5',
    candidatNom: 'Gharbi',
    candidatPrenom: 'Nour',
    candidatEmail: 'nour.gharbi@exemple.com',
    candidatTelephone: '+216 26 555 666',
    dateNaissance: '2002-07-21',
    nationalite: 'Tunisienne',
    adresse: 'Ennasr 2, Tunis',
    ville: 'Tunis',
    pays: 'Tunisie',
    dernierDiplome: 'Licence en informatique de gestion',
    etablissementOrigine: 'ISG Tunis',
    moyenneDerniereAnnee: 15.9,
    formationId: 4,
    formationTitre: 'Master en business analytics',
    institution: 'ISB',
    statut: 'ACCEPTEE',
    dateCreation: '2026-11-08T11:00:00Z',
    dateMiseAJour: '2026-11-14T09:40:00Z',
    consentementRgpd: true,
    dateConsentement: '2026-11-08T11:00:00Z',
    scoreDossier: 92,
    documents: [
      { id: 'doc-40', nom: 'Pièce d’identité', type: 'PDF', taille: '1.2 Mo', dateUpload: '2026-11-08', statut: 'VALIDE', url: '#' },
      { id: 'doc-41', nom: 'Relevés Licence 3 ans', type: 'PDF', taille: '4.5 Mo', dateUpload: '2026-11-08', statut: 'VALIDE', url: '#' },
      { id: 'doc-42', nom: 'Diplôme de Licence', type: 'PDF', taille: '1.5 Mo', dateUpload: '2026-11-08', statut: 'VALIDE', url: '#' },
      { id: 'doc-43', nom: 'CV & Lettre', type: 'PDF', taille: '1.1 Mo', dateUpload: '2026-11-08', statut: 'VALIDE', url: '#' }
    ],
    decisionFinale: {
      decision: 'ADMIS',
      date: '2026-11-14T09:40:00Z',
      auteur: 'Pr. Mohamed Gargouri',
      motif: 'Profil exceptionnel correspondant parfaitement aux attentes du Master Business Analytics.'
    }
  },
  {
    id: 'SC-2027-0102',
    candidatId: 'usr-candidat-6',
    candidatNom: 'Jaziri',
    candidatPrenom: 'Salma',
    candidatEmail: 'salma.jaziri@exemple.com',
    candidatTelephone: '+216 28 777 888',
    dateNaissance: '2003-12-14',
    nationalite: 'Tunisienne',
    adresse: 'Route de Gabès km 2, Sfax',
    ville: 'Sfax',
    pays: 'Tunisie',
    dernierDiplome: 'Licence en génie mécanique',
    etablissementOrigine: 'ISET Sfax',
    moyenneDerniereAnnee: 14.5,
    formationId: 5,
    formationTitre: 'Cycle ingénieur en génie industriel',
    institution: 'IIT',
    statut: 'ENTRETIEN_PLANIFIE',
    dateCreation: '2026-11-10T14:00:00Z',
    dateMiseAJour: '2026-11-14T10:00:00Z',
    consentementRgpd: true,
    dateConsentement: '2026-11-10T14:00:00Z',
    scoreDossier: 81,
    interviewId: 'int-001',
    documents: [
      { id: 'doc-50', nom: 'Pièce d’identité', type: 'PDF', taille: '1.0 Mo', dateUpload: '2026-11-10', statut: 'VALIDE', url: '#' },
      { id: 'doc-51', nom: 'Relevés ISET', type: 'PDF', taille: '3.0 Mo', dateUpload: '2026-11-10', statut: 'VALIDE', url: '#' },
      { id: 'doc-52', nom: 'Diplôme Licence', type: 'PDF', taille: '1.4 Mo', dateUpload: '2026-11-10', statut: 'VALIDE', url: '#' },
      { id: 'doc-53', nom: 'Photo', type: 'JPG', taille: '0.5 Mo', dateUpload: '2026-11-10', statut: 'VALIDE', url: '#' }
    ]
  },
  {
    id: 'SC-2027-0181',
    candidatId: 'usr-candidat-7',
    candidatNom: 'Chaabane',
    candidatPrenom: 'Omar',
    candidatEmail: 'omar.chaabane@exemple.com',
    candidatTelephone: '+216 21 999 000',
    dateNaissance: '2001-03-30',
    nationalite: 'Tunisienne',
    adresse: 'Route de l’Aéroport km 4, Sfax',
    ville: 'Sfax',
    pays: 'Tunisie',
    dernierDiplome: 'Licence en Histoire',
    etablissementOrigine: 'Faculté des Lettres',
    moyenneDerniereAnnee: 10.5,
    formationId: 6,
    formationTitre: 'Master en finance',
    institution: 'ISB',
    statut: 'REFUSEE',
    dateCreation: '2026-11-10T08:00:00Z',
    dateMiseAJour: '2026-11-13T17:00:00Z',
    consentementRgpd: true,
    dateConsentement: '2026-11-10T08:00:00Z',
    scoreDossier: 45,
    documents: [
      { id: 'doc-60', nom: 'Pièce d’identité', type: 'PDF', taille: '1.0 Mo', dateUpload: '2026-11-10', statut: 'VALIDE', url: '#' },
      { id: 'doc-61', nom: 'Relevés', type: 'PDF', taille: '1.8 Mo', dateUpload: '2026-11-10', statut: 'VALIDE', url: '#' }
    ],
    decisionFinale: {
      decision: 'REFUSE',
      date: '2026-11-13T17:00:00Z',
      auteur: 'Sarra Mansour',
      motif: 'Prérequis académiques en finance et gestion quantitative non validés.'
    }
  }
]

export const INITIAL_INTERVIEW_SLOTS: InterviewSlot[] = [
  { id: 'slot-1', date: '2026-11-18', heureDebut: '09:00', heureFin: '09:45', intervenant: 'Dr. Ahmed Fakhfakh (IIT)', disponible: true, mode: 'VISIOCONFERENCE', lieu: 'Lien Teams / Google Meet' },
  { id: 'slot-2', date: '2026-11-18', heureDebut: '10:00', heureFin: '10:45', intervenant: 'Dr. Ahmed Fakhfakh (IIT)', disponible: true, mode: 'VISIOCONFERENCE', lieu: 'Lien Teams / Google Meet' },
  { id: 'slot-3', date: '2026-11-18', heureDebut: '14:00', heureFin: '14:45', intervenant: 'Pr. Sonia Rekik (IIT)', disponible: false, mode: 'PRESENTIEL', lieu: 'Campus IIT Technopole - Salle B12' },
  { id: 'slot-4', date: '2026-11-19', heureDebut: '09:30', heureFin: '10:15', intervenant: 'Dr. Mounir Kammoun (ISB)', disponible: true, mode: 'VISIOCONFERENCE', lieu: 'Lien Teams / Google Meet' },
  { id: 'slot-5', date: '2026-11-19', heureDebut: '11:00', heureFin: '11:45', intervenant: 'Dr. Mounir Kammoun (ISB)', disponible: true, mode: 'PRESENTIEL', lieu: 'Campus ISB - Bureau Admissions' },
  { id: 'slot-6', date: '2026-11-20', heureDebut: '15:00', heureFin: '15:45', intervenant: 'Dr. Ahmed Fakhfakh (IIT)', disponible: true, mode: 'VISIOCONFERENCE', lieu: 'Lien Teams / Google Meet' }
]

export const INITIAL_INTERVIEWS: Interview[] = [
  {
    id: 'int-001',
    applicationId: 'SC-2027-0102',
    candidatNom: 'Salma Jaziri',
    candidatEmail: 'salma.jaziri@exemple.com',
    formationTitre: 'Cycle ingénieur en génie industriel (IIT)',
    statut: 'CONFIRME',
    slot: {
      id: 'slot-3',
      date: '2026-11-18',
      heureDebut: '14:00',
      heureFin: '14:45',
      intervenant: 'Pr. Sonia Rekik (IIT)',
      disponible: false,
      mode: 'PRESENTIEL',
      lieu: 'Campus IIT Technopole - Salle B12'
    },
    salle: 'Campus IIT Technopole - Salle B12',
    evaluePar: 'Pr. Sonia Rekik'
  }
]

export const INITIAL_USERS: User[] = [
  { id: 'usr-candidat-1', email: 'amira.benali@exemple.com', prenom: 'Amira', nom: 'Ben Ali', role: 'CANDIDAT', institution: 'IIT', actif: true, dateCreation: '2026-11-10' },
  { id: 'usr-admissions-1', email: 'sarra.mansour@smartcampus.tn', prenom: 'Sarra', nom: 'Mansour', role: 'RESPONSABLE_ENTRETIEN', institution: 'TOUTES', actif: true, dateCreation: '2026-09-01' },
  { id: 'usr-academic-1', email: 'ahmed.fakhfakh@iit.tn', prenom: 'Dr. Ahmed', nom: 'Fakhfakh', role: 'RESPONSABLE_ACADEMIQUE', institution: 'IIT', actif: true, dateCreation: '2026-09-01' },
  { id: 'usr-direction-1', email: 'direction@nau.tn', prenom: 'Pr. Mohamed', nom: 'Gargouri', role: 'DIRECTION', institution: 'TOUTES', actif: true, dateCreation: '2026-08-15' },
  { id: 'usr-admin-1', email: 'admin@smartcampus.tn', prenom: 'Karim', nom: 'Trabelsi', role: 'ADMINISTRATEUR', institution: 'TOUTES', actif: true, dateCreation: '2026-08-01' }
]

export const INITIAL_CAMPAIGNS: Campaign[] = [
  { id: 'cmp-2027', nom: 'Campagne Principale 2027-2028', anneeUniversitaire: '2027-2028', dateOuverture: '2027-03-01', dateCloture: '2027-08-31', statut: 'OUVERTE', candidaturesCount: 248 },
  { id: 'cmp-2026-printemps', nom: 'Session de Printemps 2026-2027', anneeUniversitaire: '2026-2027', dateOuverture: '2026-11-01', dateCloture: '2027-01-15', statut: 'A_VENIR', candidaturesCount: 34 },
  { id: 'cmp-2026', nom: 'Campagne Annuelle 2026-2027', anneeUniversitaire: '2026-2027', dateOuverture: '2026-03-01', dateCloture: '2026-09-15', statut: 'CLOTUREE', candidaturesCount: 412 }
]

export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'conv-ai-001',
    userName: 'Amira Ben Ali',
    sujet: 'Orientation & choix de parcours',
    type: 'ORIENTATION_IA',
    dateCreation: '2026-11-10T11:00:00Z',
    derniereActivite: '2026-11-13T16:00:00Z',
    messages: [
      {
        id: 'msg-1',
        conversationId: 'conv-ai-001',
        sender: 'assistant',
        senderName: 'Assistant IA SmartCampus',
        text: 'Bonjour Amira ! Je suis votre conseiller virtuel d’orientation pour l’IIT et l’ISB. Parlez-moi de vos centres d’intérêt ou de votre parcours pour identifier la formation idéale.',
        timestamp: '2026-11-10T11:00:00Z'
      },
      {
        id: 'msg-2',
        conversationId: 'conv-ai-001',
        sender: 'user',
        senderName: 'Amira Ben Ali',
        text: 'J’hésite entre le Cycle ingénieur en informatique à l’IIT et le Master Business Analytics à l’ISB. Quelles sont les principales différences en termes de débouchés ?',
        timestamp: '2026-11-10T11:05:00Z'
      },
      {
        id: 'msg-3',
        conversationId: 'conv-ai-001',
        sender: 'assistant',
        senderName: 'Assistant IA SmartCampus',
        text: 'Excellente question ! Le **Cycle ingénieur en informatique de l’IIT** est une formation technique approfondie (Bac+5 en 3 ans) axée sur le développement logiciel de grande échelle, les architectures Cloud et l’ingénierie des systèmes. Vos débouchés seront Software Engineer, Cloud Architect ou Data Engineer.\n\nLe **Master en Business Analytics de l’ISB** (Bac+5 en 2 ans après une Licence) allie statistiques, data visualisation et prise de décision business/stratégique. Vos débouchés seront Business Analyst, Consultant en pilotage de la performance ou Product Manager Data.\n\nSi vous préférez coder et concevoir des systèmes, l’IIT est idéale. Si vous préférez le management et l’analyse financière/stratégique appuyée par la donnée, l’ISB est plus adaptée !',
        timestamp: '2026-11-10T11:06:00Z'
      }
    ]
  },
  {
    id: 'conv-admissions-001',
    userName: 'Amira Ben Ali',
    sujet: 'Question sur les relevés de notes',
    type: 'SUPPORT_ADMISSIONS',
    dateCreation: '2026-11-12T14:30:00Z',
    derniereActivite: '2026-11-12T15:10:00Z',
    messages: [
      {
        id: 'msg-10',
        conversationId: 'conv-admissions-001',
        sender: 'user',
        senderName: 'Amira Ben Ali',
        text: 'Bonjour, est-ce que les relevés scannés en noir et blanc sont acceptés ou faut-il impérativement des scans couleur ?',
        timestamp: '2026-11-12T14:30:00Z'
      },
      {
        id: 'msg-11',
        conversationId: 'conv-admissions-001',
        sender: 'admissions',
        senderName: 'Service Admissions (Sarra M.)',
        text: 'Bonjour Amira. Les scans en noir et blanc sont acceptés à condition que le tampon officiel et la signature de votre établissement d’origine soient parfaitement lisibles. N’hésitez pas à déposer votre document.',
        timestamp: '2026-11-12T15:10:00Z'
      }
    ]
  }
]
