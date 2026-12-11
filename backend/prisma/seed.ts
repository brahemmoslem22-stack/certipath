/**
 * Données initiales de CertiPath.
 * Lancement : npm run db:seed (ou automatiquement après `prisma migrate reset`).
 *
 * Les coûts sont indicatifs : prix publics des examens convertis à environ 3,1 TND pour 1 USD.
 * Ils doivent être vérifiés et mis à jour depuis le back-office.
 */
import { type Domaine, type Niveau, PrismaClient, Role, type TypeRessource } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

// ---------------------------------------------------------------------
// Éditeurs
// ---------------------------------------------------------------------
const EDITEURS = [
  { nom: 'AWS', siteWeb: 'https://aws.amazon.com/certification/' },
  { nom: 'Microsoft', siteWeb: 'https://learn.microsoft.com/credentials/' },
  { nom: 'Google Cloud', siteWeb: 'https://cloud.google.com/learn/certification' },
  { nom: 'Cisco', siteWeb: 'https://www.cisco.com/site/us/en/learn/training-certifications/' },
  { nom: 'CompTIA', siteWeb: 'https://www.comptia.org/certifications' },
  { nom: 'Linux Foundation', siteWeb: 'https://training.linuxfoundation.org/certification-catalog/' },
  { nom: 'HashiCorp', siteWeb: 'https://developer.hashicorp.com/certifications' },
  { nom: 'Red Hat', siteWeb: 'https://www.redhat.com/en/services/certifications' },
  { nom: 'ISC2', siteWeb: 'https://www.isc2.org/certifications' },
  { nom: 'EC-Council', siteWeb: 'https://www.eccouncil.org/' },
  { nom: 'Huawei', siteWeb: 'https://e.huawei.com/en/talent/cert/' },
];

// ---------------------------------------------------------------------
// Certifications (dureeMois = préparation à 6 h de révision par semaine)
// ---------------------------------------------------------------------
type CertifSeed = {
  editeur: string;
  code: string;
  nom: string;
  niveau: Niveau;
  domaine: Domaine;
  dureeMois: number;
  validiteAns: number | null;
  coutTND: number;
  description: string;
  prerequis?: string[];
};

const CERTIFICATIONS: CertifSeed[] = [
  // --- Cloud ---
  {
    editeur: 'AWS',
    code: 'CLF-C02',
    nom: 'AWS Certified Cloud Practitioner',
    niveau: 'DEBUTANT',
    domaine: 'CLOUD',
    dureeMois: 1,
    validiteAns: 3,
    coutTND: 310,
    description:
      'Certification d’entrée dans le cloud AWS : concepts du cloud, services principaux, sécurité, facturation et modèle de responsabilité partagée. Idéale pour un premier pas, sans prérequis technique.',
  },
  {
    editeur: 'AWS',
    code: 'SAA-C03',
    nom: 'AWS Certified Solutions Architect – Associate',
    niveau: 'INTERMEDIAIRE',
    domaine: 'CLOUD',
    dureeMois: 3,
    validiteAns: 3,
    coutTND: 470,
    description:
      'Concevoir des architectures sécurisées, résilientes, performantes et optimisées en coûts sur AWS. La certification cloud la plus demandée par les recruteurs.',
    prerequis: ['CLF-C02'],
  },
  {
    editeur: 'AWS',
    code: 'DVA-C02',
    nom: 'AWS Certified Developer – Associate',
    niveau: 'INTERMEDIAIRE',
    domaine: 'CLOUD',
    dureeMois: 2.5,
    validiteAns: 3,
    coutTND: 470,
    description:
      'Développer, déployer et déboguer des applications cloud sur AWS : Lambda, API Gateway, DynamoDB, CI/CD et SDK.',
    prerequis: ['CLF-C02'],
  },
  {
    editeur: 'AWS',
    code: 'SAP-C02',
    nom: 'AWS Certified Solutions Architect – Professional',
    niveau: 'AVANCE',
    domaine: 'CLOUD',
    dureeMois: 5,
    validiteAns: 3,
    coutTND: 930,
    description: 'Architectures complexes multi-comptes, migrations à grande échelle et optimisation avancée sur AWS.',
    prerequis: ['SAA-C03'],
  },
  {
    editeur: 'Microsoft',
    code: 'AZ-900',
    nom: 'Microsoft Azure Fundamentals',
    niveau: 'DEBUTANT',
    domaine: 'CLOUD',
    dureeMois: 1,
    validiteAns: null,
    coutTND: 310,
    description:
      'Fondamentaux du cloud et des services Azure. Les certifications « Fundamentals » n’expirent pas. Des bons d’examen gratuits sont régulièrement offerts lors d’événements Microsoft.',
  },
  {
    editeur: 'Microsoft',
    code: 'AZ-104',
    nom: 'Microsoft Azure Administrator Associate',
    niveau: 'INTERMEDIAIRE',
    domaine: 'CLOUD',
    dureeMois: 3,
    validiteAns: 1,
    coutTND: 510,
    description:
      'Gérer identités, stockage, calcul, réseaux virtuels et supervision dans Azure. Renouvellement annuel gratuit en ligne sur Microsoft Learn.',
    prerequis: ['AZ-900'],
  },
  {
    editeur: 'Microsoft',
    code: 'AZ-305',
    nom: 'Microsoft Azure Solutions Architect Expert',
    niveau: 'AVANCE',
    domaine: 'CLOUD',
    dureeMois: 4,
    validiteAns: 1,
    coutTND: 510,
    description:
      'Concevoir des solutions d’infrastructure, de données et d’identité sur Azure. Nécessite d’avoir obtenu l’AZ-104.',
    prerequis: ['AZ-104'],
  },
  {
    editeur: 'Google Cloud',
    code: 'GCP-ACE',
    nom: 'Google Cloud Associate Cloud Engineer',
    niveau: 'INTERMEDIAIRE',
    domaine: 'CLOUD',
    dureeMois: 2.5,
    validiteAns: 3,
    coutTND: 390,
    description: 'Déployer des applications, surveiller les opérations et gérer des solutions sur Google Cloud.',
  },

  // --- Réseaux ---
  {
    editeur: 'Huawei',
    code: 'HCIA-DATACOM',
    nom: 'Huawei HCIA-Datacom',
    niveau: 'DEBUTANT',
    domaine: 'RESEAUX',
    dureeMois: 2,
    validiteAns: 3,
    coutTND: 620,
    description:
      'Bases des réseaux de données : routage, commutation, WLAN et sécurité sur équipements Huawei. Souvent préparée via les Huawei ICT Academy des universités tunisiennes.',
  },
  {
    editeur: 'CompTIA',
    code: 'N10-009',
    nom: 'CompTIA Network+',
    niveau: 'DEBUTANT',
    domaine: 'RESEAUX',
    dureeMois: 2,
    validiteAns: 3,
    coutTND: 1140,
    description:
      'Certification réseau indépendante des constructeurs : modèle OSI, adressage, câblage, dépannage et sécurité réseau.',
  },
  {
    editeur: 'Cisco',
    code: 'CCNA',
    nom: 'Cisco Certified Network Associate (200-301)',
    niveau: 'INTERMEDIAIRE',
    domaine: 'RESEAUX',
    dureeMois: 4,
    validiteAns: 3,
    coutTND: 930,
    description:
      'La référence des réseaux : IPv4/IPv6, VLAN, routage OSPF, sécurité, automatisation et sans-fil. Très reconnue par les opérateurs et intégrateurs tunisiens.',
  },
  {
    editeur: 'Huawei',
    code: 'HCIP-DATACOM',
    nom: 'Huawei HCIP-Datacom Core Technology',
    niveau: 'INTERMEDIAIRE',
    domaine: 'RESEAUX',
    dureeMois: 3,
    validiteAns: 3,
    coutTND: 930,
    description: 'Technologies avancées de routage et de commutation pour réseaux d’entreprise sur équipements Huawei.',
    prerequis: ['HCIA-DATACOM'],
  },
  {
    editeur: 'Cisco',
    code: 'CCNP-ENCOR',
    nom: 'Cisco CCNP Enterprise – ENCOR (350-401)',
    niveau: 'AVANCE',
    domaine: 'RESEAUX',
    dureeMois: 6,
    validiteAns: 3,
    coutTND: 1240,
    description:
      'Examen central du CCNP Enterprise : architecture, virtualisation, infrastructure, assurance réseau, sécurité et automatisation.',
    prerequis: ['CCNA'],
  },

  // --- Télécom ---
  {
    editeur: 'Huawei',
    code: 'HCIA-5G',
    nom: 'Huawei HCIA-5G',
    niveau: 'DEBUTANT',
    domaine: 'TELECOM',
    dureeMois: 2,
    validiteAns: 3,
    coutTND: 620,
    description: 'Fondamentaux de la 5G : architecture du réseau, interface radio, réseau cœur et cas d’usage.',
  },
  {
    editeur: 'Huawei',
    code: 'HCIP-5G-RAN',
    nom: 'Huawei HCIP-5G-RAN',
    niveau: 'INTERMEDIAIRE',
    domaine: 'TELECOM',
    dureeMois: 3,
    validiteAns: 3,
    coutTND: 930,
    description: 'Planification, déploiement et optimisation du réseau d’accès radio 5G.',
    prerequis: ['HCIA-5G'],
  },

  // --- Cybersécurité ---
  {
    editeur: 'ISC2',
    code: 'ISC2-CC',
    nom: 'ISC2 Certified in Cybersecurity (CC)',
    niveau: 'DEBUTANT',
    domaine: 'CYBERSECURITE',
    dureeMois: 1,
    validiteAns: 3,
    coutTND: 0,
    description:
      'Premier pas en cybersécurité. Formation et examen proposés gratuitement par ISC2 dans le cadre de son programme « One Million Certified in Cybersecurity » ; une cotisation annuelle s’applique après réussite.',
  },
  {
    editeur: 'CompTIA',
    code: 'SY0-701',
    nom: 'CompTIA Security+',
    niveau: 'DEBUTANT',
    domaine: 'CYBERSECURITE',
    dureeMois: 2.5,
    validiteAns: 3,
    coutTND: 1250,
    description:
      'Concepts fondamentaux de sécurité : menaces, architecture, opérations, gestion des risques et conformité.',
  },
  {
    editeur: 'Cisco',
    code: 'CBROPS',
    nom: 'Cisco CyberOps Associate (200-201)',
    niveau: 'INTERMEDIAIRE',
    domaine: 'CYBERSECURITE',
    dureeMois: 3,
    validiteAns: 3,
    coutTND: 930,
    description:
      'Opérations d’un SOC : supervision, analyse d’intrusions, réponse aux incidents et politiques de sécurité.',
    prerequis: ['SY0-701'],
  },
  {
    editeur: 'EC-Council',
    code: 'CEH',
    nom: 'Certified Ethical Hacker (CEH)',
    niveau: 'AVANCE',
    domaine: 'CYBERSECURITE',
    dureeMois: 4,
    validiteAns: 3,
    coutTND: 3720,
    description:
      'Techniques et outils de tests d’intrusion éthiques : reconnaissance, exploitation, attaques web et réseau.',
    prerequis: ['SY0-701'],
  },

  // --- DevOps ---
  {
    editeur: 'Linux Foundation',
    code: 'KCNA',
    nom: 'Kubernetes and Cloud Native Associate',
    niveau: 'DEBUTANT',
    domaine: 'DEVOPS',
    dureeMois: 1.5,
    validiteAns: 2,
    coutTND: 780,
    description:
      'Fondamentaux de Kubernetes et de l’écosystème cloud native : conteneurs, orchestration, observabilité et livraison continue.',
  },
  {
    editeur: 'HashiCorp',
    code: 'TF-ASSOCIATE',
    nom: 'HashiCorp Terraform Associate',
    niveau: 'INTERMEDIAIRE',
    domaine: 'DEVOPS',
    dureeMois: 1.5,
    validiteAns: 2,
    coutTND: 220,
    description:
      'Infrastructure as Code avec Terraform : configuration, état, modules et workflows. Une des certifications DevOps les plus abordables.',
  },
  {
    editeur: 'Red Hat',
    code: 'EX200',
    nom: 'Red Hat Certified System Administrator (RHCSA)',
    niveau: 'INTERMEDIAIRE',
    domaine: 'DEVOPS',
    dureeMois: 3,
    validiteAns: 3,
    coutTND: 1550,
    description:
      'Examen 100 % pratique d’administration Linux : stockage, utilisateurs, services, sécurité et conteneurs.',
  },
  {
    editeur: 'Linux Foundation',
    code: 'CKA',
    nom: 'Certified Kubernetes Administrator (CKA)',
    niveau: 'AVANCE',
    domaine: 'DEVOPS',
    dureeMois: 3,
    validiteAns: 2,
    coutTND: 1380,
    description:
      'Examen pratique d’administration de clusters Kubernetes : installation, réseau, stockage, sécurité et dépannage.',
    prerequis: ['KCNA'],
  },

  // --- Data ---
  {
    editeur: 'Microsoft',
    code: 'DP-900',
    nom: 'Microsoft Azure Data Fundamentals',
    niveau: 'DEBUTANT',
    domaine: 'DATA',
    dureeMois: 1,
    validiteAns: null,
    coutTND: 310,
    description: 'Concepts des données relationnelles, non relationnelles et de l’analytique sur Azure.',
  },
  {
    editeur: 'Microsoft',
    code: 'DP-700',
    nom: 'Microsoft Fabric Data Engineer Associate',
    niveau: 'INTERMEDIAIRE',
    domaine: 'DATA',
    dureeMois: 3,
    validiteAns: 1,
    coutTND: 510,
    description: 'Ingestion, transformation et sécurisation des données avec Microsoft Fabric.',
    prerequis: ['DP-900'],
  },
  {
    editeur: 'AWS',
    code: 'DEA-C01',
    nom: 'AWS Certified Data Engineer – Associate',
    niveau: 'INTERMEDIAIRE',
    domaine: 'DATA',
    dureeMois: 3,
    validiteAns: 3,
    coutTND: 470,
    description: 'Pipelines de données sur AWS : ingestion, stockage, transformation, orchestration et gouvernance.',
    prerequis: ['CLF-C02'],
  },
];

// ---------------------------------------------------------------------
// Questions d'examens blancs (option correcte en premier ; mélangées à l'affichage)
// ---------------------------------------------------------------------
type QuestionSeed = { theme: string; intitule: string; bonne: string; mauvaises: string[]; explications: string };

const QUESTIONS: Record<string, QuestionSeed[]> = {
  'CLF-C02': [
    {
      theme: 'Concepts du cloud',
      intitule: 'Quel avantage du cloud permet de payer uniquement les ressources réellement consommées ?',
      bonne: 'Le paiement à l’usage',
      mauvaises: ['La haute disponibilité', 'La localisation des données', 'Le support Enterprise'],
      explications:
        'Le modèle de paiement à l’usage (pay-as-you-go) remplace les dépenses d’investissement par des dépenses variables.',
    },
    {
      theme: 'Sécurité',
      intitule:
        'Selon le modèle de responsabilité partagée, qui est responsable de la mise à jour du système d’exploitation d’une instance EC2 ?',
      bonne: 'Le client',
      mauvaises: ['AWS', 'Le fournisseur de l’AMI', 'Personne, c’est automatique'],
      explications:
        'Pour EC2 (IaaS), le client gère le système invité, ses correctifs et sa configuration ; AWS sécurise l’infrastructure physique.',
    },
    {
      theme: 'Services',
      intitule: 'Quel service AWS fournit un stockage d’objets durable et évolutif ?',
      bonne: 'Amazon S3',
      mauvaises: ['Amazon EBS', 'Amazon RDS', 'AWS Lambda'],
      explications:
        'Amazon S3 est le service de stockage d’objets ; EBS fournit des volumes en mode bloc attachés aux instances.',
    },
    {
      theme: 'Infrastructure mondiale',
      intitule: 'Qu’est-ce qu’une zone de disponibilité (AZ) ?',
      bonne: 'Un ou plusieurs centres de données isolés au sein d’une Région',
      mauvaises: [
        'Un point de présence CloudFront',
        'Un groupe de Régions sur un même continent',
        'Un compte AWS secondaire',
      ],
      explications: 'Chaque Région contient plusieurs AZ isolées physiquement, reliées par un réseau à faible latence.',
    },
    {
      theme: 'Services',
      intitule: 'Quel service permet d’exécuter du code sans gérer de serveurs ?',
      bonne: 'AWS Lambda',
      mauvaises: ['Amazon EC2', 'Amazon Lightsail', 'AWS Outposts'],
      explications: 'Lambda est le service de calcul sans serveur : on paie à la durée d’exécution du code.',
    },
    {
      theme: 'Sécurité',
      intitule: 'Quelle bonne pratique s’applique au compte utilisateur racine (root) ?',
      bonne: 'Activer la MFA et ne pas l’utiliser au quotidien',
      mauvaises: [
        'Partager ses identifiants avec l’équipe',
        'Créer des clés d’accès pour les scripts',
        'Le supprimer après la création du compte',
      ],
      explications:
        'Le compte racine doit être protégé par MFA et réservé aux rares tâches qui l’exigent ; on utilise IAM pour le reste.',
    },
    {
      theme: 'Facturation',
      intitule: 'Quel outil permet de recevoir une alerte quand les dépenses dépassent un seuil ?',
      bonne: 'AWS Budgets',
      mauvaises: ['AWS Artifact', 'Amazon Inspector', 'AWS Config'],
      explications: 'AWS Budgets envoie des alertes lorsque les coûts réels ou prévus dépassent le budget défini.',
    },
    {
      theme: 'Services',
      intitule: 'Quel service fournit une base de données relationnelle gérée ?',
      bonne: 'Amazon RDS',
      mauvaises: ['Amazon DynamoDB', 'Amazon S3 Glacier', 'Amazon ElastiCache'],
      explications: 'RDS gère des moteurs relationnels (PostgreSQL, MySQL…) ; DynamoDB est une base NoSQL clé-valeur.',
    },
  ],
  'AZ-900': [
    {
      theme: 'Concepts du cloud',
      intitule:
        'Dans quel modèle le fournisseur gère-t-il le système d’exploitation et l’environnement d’exécution, le client gérant seulement son application et ses données ?',
      bonne: 'PaaS',
      mauvaises: ['IaaS', 'On-premises', 'Colocation'],
      explications: 'En PaaS (ex. Azure App Service), le fournisseur gère la plateforme ; le client déploie son code.',
    },
    {
      theme: 'Architecture',
      intitule: 'Quel élément Azure regroupe logiquement des ressources qui partagent le même cycle de vie ?',
      bonne: 'Un groupe de ressources',
      mauvaises: ['Une zone de disponibilité', 'Un abonnement Enterprise', 'Un tenant Microsoft Entra'],
      explications: 'Le groupe de ressources sert à gérer, déployer et supprimer ensemble des ressources liées.',
    },
    {
      theme: 'Identité',
      intitule: 'Quel service gère les identités et l’authentification dans Azure ?',
      bonne: 'Microsoft Entra ID',
      mauvaises: ['Azure Monitor', 'Azure Policy', 'Azure Arc'],
      explications: 'Microsoft Entra ID (anciennement Azure AD) gère utilisateurs, groupes, SSO et MFA.',
    },
    {
      theme: 'Gouvernance',
      intitule: 'Quel service permet d’imposer des règles, par exemple autoriser uniquement certaines régions ?',
      bonne: 'Azure Policy',
      mauvaises: ['Azure Advisor', 'Azure Blueprints Monitor', 'Microsoft Defender for Cloud'],
      explications: 'Azure Policy évalue et impose des règles de conformité sur les ressources.',
    },
    {
      theme: 'Coûts',
      intitule: 'Quel outil estime le coût mensuel d’une future architecture Azure ?',
      bonne: 'La calculatrice de prix Azure',
      mauvaises: ['Azure Service Health', 'Le portail Microsoft Learn', 'Azure Resource Graph'],
      explications: 'La calculatrice de prix (Pricing Calculator) estime le coût de services avant leur déploiement.',
    },
    {
      theme: 'Concepts du cloud',
      intitule: 'Qu’est-ce que l’élasticité ?',
      bonne: 'Ajuster automatiquement les ressources selon la demande',
      mauvaises: [
        'Garantir une disponibilité de 100 %',
        'Chiffrer les données au repos',
        'Héberger les données dans un seul pays',
      ],
      explications: 'L’élasticité ajoute ou retire des ressources automatiquement en fonction de la charge.',
    },
  ],
  CCNA: [
    {
      theme: 'Adressage IP',
      intitule: 'Combien d’adresses hôtes utilisables offre un sous-réseau /26 ?',
      bonne: '62',
      mauvaises: ['64', '30', '126'],
      explications: 'Un /26 laisse 6 bits d’hôte : 2⁶ = 64 adresses, moins l’adresse réseau et la diffusion, soit 62.',
    },
    {
      theme: 'Modèle OSI',
      intitule: 'À quelle couche du modèle OSI fonctionne un commutateur (switch) classique ?',
      bonne: 'Couche 2 – Liaison de données',
      mauvaises: ['Couche 1 – Physique', 'Couche 3 – Réseau', 'Couche 4 – Transport'],
      explications: 'Un switch transfère les trames selon les adresses MAC, informations de la couche 2.',
    },
    {
      theme: 'Commutation',
      intitule: 'Quel protocole évite les boucles dans un réseau commuté redondant ?',
      bonne: 'STP (Spanning Tree Protocol)',
      mauvaises: ['OSPF', 'HSRP', 'DHCP'],
      explications: 'STP bloque certains ports pour obtenir une topologie logique sans boucle.',
    },
    {
      theme: 'Routage',
      intitule: 'Quelle est la distance administrative par défaut d’OSPF sur un routeur Cisco ?',
      bonne: '110',
      mauvaises: ['90', '120', '1'],
      explications: 'OSPF = 110, EIGRP interne = 90, RIP = 120, route statique = 1.',
    },
    {
      theme: 'Commutation',
      intitule: 'À quoi sert un lien « trunk » 802.1Q ?',
      bonne: 'Transporter le trafic de plusieurs VLAN sur un même lien',
      mauvaises: [
        'Agréger plusieurs liens physiques',
        'Chiffrer le trafic entre deux switchs',
        'Attribuer des adresses IP aux hôtes',
      ],
      explications: 'Le trunk étiquette les trames avec l’identifiant de VLAN (802.1Q) pour en transporter plusieurs.',
    },
    {
      theme: 'Services IP',
      intitule: 'Quel mécanisme permet à plusieurs hôtes privés de partager une seule adresse IP publique ?',
      bonne: 'PAT (surcharge NAT)',
      mauvaises: ['NAT statique', 'DNS', 'ARP'],
      explications: 'Le PAT distingue les sessions par numéro de port pour partager une adresse publique.',
    },
    {
      theme: 'Adressage IP',
      intitule: 'Quelle adresse IPv6 est une adresse link-local ?',
      bonne: 'FE80::1',
      mauvaises: ['2001:DB8::1', 'FF02::1', '::1'],
      explications:
        'Les adresses link-local commencent par FE80::/10. FF02::1 est une multidiffusion, ::1 la boucle locale.',
    },
    {
      theme: 'Sécurité',
      intitule: 'Quelle fonction de switch limite le nombre d’adresses MAC apprises sur un port ?',
      bonne: 'Port security',
      mauvaises: ['PortFast', 'EtherChannel', 'CDP'],
      explications: 'Port security restreint et contrôle les adresses MAC autorisées sur un port d’accès.',
    },
  ],
  'SY0-701': [
    {
      theme: 'Menaces',
      intitule:
        'Un e-mail imitant la banque pousse l’utilisateur à saisir ses identifiants sur un faux site. De quelle attaque s’agit-il ?',
      bonne: 'Hameçonnage (phishing)',
      mauvaises: ['Déni de service', 'Injection SQL', 'Attaque par force brute'],
      explications: 'Le phishing utilise l’ingénierie sociale pour voler des informations sensibles.',
    },
    {
      theme: 'Cryptographie',
      intitule: 'Quel algorithme est un chiffrement symétrique ?',
      bonne: 'AES',
      mauvaises: ['RSA', 'ECC', 'Diffie-Hellman'],
      explications: 'AES utilise la même clé pour chiffrer et déchiffrer ; RSA et ECC sont asymétriques.',
    },
    {
      theme: 'Contrôle d’accès',
      intitule: 'Quel principe consiste à n’accorder que les droits strictement nécessaires ?',
      bonne: 'Le moindre privilège',
      mauvaises: ['La défense en profondeur', 'La séparation des réseaux', 'La non-répudiation'],
      explications: 'Le moindre privilège réduit la surface d’attaque et l’impact d’un compte compromis.',
    },
    {
      theme: 'Opérations',
      intitule: 'Quelle étape de la réponse à incident vise à empêcher la propagation d’une attaque ?',
      bonne: 'Le confinement',
      mauvaises: ['La préparation', 'Les leçons apprises', 'La détection'],
      explications: 'Le confinement isole les systèmes touchés avant l’éradication et la récupération.',
    },
    {
      theme: 'Cryptographie',
      intitule: 'Quel mécanisme garantit l’intégrité d’un fichier téléchargé ?',
      bonne: 'Comparer son empreinte de hachage (SHA-256)',
      mauvaises: ['Le compresser', 'Le chiffrer avec AES', 'Le renommer'],
      explications: 'Une empreinte identique à celle publiée prouve que le fichier n’a pas été modifié.',
    },
  ],
  KCNA: [
    {
      theme: 'Kubernetes',
      intitule: 'Quelle est la plus petite unité déployable dans Kubernetes ?',
      bonne: 'Le Pod',
      mauvaises: ['Le Node', 'Le Deployment', 'Le Namespace'],
      explications: 'Un Pod regroupe un ou plusieurs conteneurs partageant réseau et stockage.',
    },
    {
      theme: 'Kubernetes',
      intitule: 'Quel composant du plan de contrôle stocke l’état du cluster ?',
      bonne: 'etcd',
      mauvaises: ['kubelet', 'kube-proxy', 'CoreDNS'],
      explications: 'etcd est la base clé-valeur distribuée qui conserve l’état du cluster.',
    },
    {
      theme: 'Kubernetes',
      intitule: 'Quel objet expose un ensemble de Pods via une adresse stable ?',
      bonne: 'Un Service',
      mauvaises: ['Un ConfigMap', 'Un ReplicaSet', 'Un PersistentVolume'],
      explications: 'Le Service fournit une IP et un nom DNS stables devant des Pods éphémères.',
    },
    {
      theme: 'Cloud native',
      intitule: 'Quel outil est un projet CNCF de supervision par collecte de métriques ?',
      bonne: 'Prometheus',
      mauvaises: ['Terraform', 'Jenkins', 'Ansible'],
      explications: 'Prometheus collecte et stocke des métriques sous forme de séries temporelles.',
    },
    {
      theme: 'Kubernetes',
      intitule: 'Quel objet gère des mises à jour progressives (rolling update) d’une application sans état ?',
      bonne: 'Un Deployment',
      mauvaises: ['Un DaemonSet', 'Un Job', 'Un Secret'],
      explications: 'Le Deployment pilote les ReplicaSets pour remplacer progressivement les anciens Pods.',
    },
  ],
};

// ---------------------------------------------------------------------
// Ressources
// ---------------------------------------------------------------------
type RessourceSeed = {
  code?: string;
  titre: string;
  type: TypeRessource;
  url: string;
  description: string;
  localisationTunisie?: string;
};

const RESSOURCES: RessourceSeed[] = [
  {
    code: 'CLF-C02',
    titre: 'AWS Skill Builder',
    type: 'COURS_GRATUIT',
    url: 'https://skillbuilder.aws',
    description: 'Plateforme officielle d’AWS : cours gratuits, dont la préparation complète au Cloud Practitioner.',
  },
  {
    code: 'CLF-C02',
    titre: 'AWS Educate',
    type: 'PROGRAMME_ETUDIANT',
    url: 'https://aws.amazon.com/education/awseducate/',
    description: 'Programme gratuit pour étudiants : parcours d’apprentissage et laboratoires sans carte bancaire.',
  },
  {
    code: 'AZ-900',
    titre: 'Microsoft Learn — parcours AZ-900',
    type: 'COURS_GRATUIT',
    url: 'https://learn.microsoft.com/training/',
    description: 'Modules officiels gratuits et évaluations d’entraînement pour toutes les certifications Microsoft.',
  },
  {
    code: 'AZ-900',
    titre: 'Azure for Students',
    type: 'PROGRAMME_ETUDIANT',
    url: 'https://azure.microsoft.com/free/students/',
    description: 'Crédit Azure gratuit pour les étudiants, sans carte bancaire, avec une adresse universitaire.',
  },
  {
    code: 'CCNA',
    titre: 'Cisco Networking Academy',
    type: 'PROGRAMME_ETUDIANT',
    url: 'https://www.netacad.com',
    description: 'Cursus CCNA officiel proposé par de nombreuses universités et écoles tunisiennes partenaires.',
  },
  {
    code: 'CCNA',
    titre: 'Jeremy’s IT Lab — CCNA complet',
    type: 'COURS_GRATUIT',
    url: 'https://www.youtube.com/@JeremysITLab',
    description:
      'Cours vidéo gratuit et très complet couvrant tout le programme du CCNA, avec laboratoires Packet Tracer.',
  },
  {
    code: 'GCP-ACE',
    titre: 'Google Cloud Skills Boost',
    type: 'COURS_GRATUIT',
    url: 'https://www.cloudskillsboost.google',
    description: 'Parcours et laboratoires pratiques Google Cloud.',
  },
  {
    code: 'KCNA',
    titre: 'Introduction to Kubernetes (LFS158)',
    type: 'COURS_GRATUIT',
    url: 'https://training.linuxfoundation.org/training/introduction-to-kubernetes/',
    description: 'Cours gratuit de la Linux Foundation pour découvrir Kubernetes.',
  },
  {
    code: 'ISC2-CC',
    titre: 'ISC2 — One Million Certified in Cybersecurity',
    type: 'COURS_GRATUIT',
    url: 'https://www.isc2.org/landing/1mcc',
    description: 'Formation officielle et examen CC gratuits proposés par ISC2.',
  },
  {
    code: 'SY0-701',
    titre: 'Professor Messer — Security+',
    type: 'COURS_GRATUIT',
    url: 'https://www.professormesser.com',
    description: 'Cours vidéo gratuit couvrant tout le programme Security+.',
  },
  {
    code: 'HCIA-DATACOM',
    titre: 'Huawei ICT Academy',
    type: 'PROGRAMME_ETUDIANT',
    url: 'https://e.huawei.com/en/talent/ict-academy',
    description:
      'Formations Huawei (HCIA, HCIP) dispensées dans les universités partenaires, souvent avec des bons d’examen.',
  },
  {
    code: 'TF-ASSOCIATE',
    titre: 'Tutoriels Terraform officiels',
    type: 'COURS_GRATUIT',
    url: 'https://developer.hashicorp.com/terraform/tutorials',
    description: 'Tutoriels pratiques gratuits de HashiCorp pour préparer le Terraform Associate.',
  },
  {
    code: 'EX200',
    titre: 'Red Hat Developer',
    type: 'PROGRAMME_ETUDIANT',
    url: 'https://developers.redhat.com',
    description: 'Abonnement développeur gratuit donnant accès à RHEL pour s’entraîner.',
  },
  {
    titre: 'GitHub Student Developer Pack',
    type: 'PROGRAMME_ETUDIANT',
    url: 'https://education.github.com/pack',
    description: 'Offres gratuites pour étudiants : outils de développement, crédits cloud et formations.',
  },
  {
    titre: 'Pearson VUE — trouver un centre d’examen',
    type: 'CENTRE_EXAMEN',
    url: 'https://www.pearsonvue.com/us/en/test-takers.html',
    description:
      'Localisateur officiel des centres agréés qui font passer les examens AWS, Cisco, Microsoft, CompTIA et d’autres.',
    localisationTunisie:
      'Centres agréés à Tunis, Sfax, Sousse et dans d’autres villes : vérifier avec le localisateur officiel',
  },
  {
    titre: 'Pearson OnVUE — examen en ligne surveillé',
    type: 'CENTRE_EXAMEN',
    url: 'https://home.pearsonvue.com/test-taker/onvue',
    description:
      'Passer l’examen depuis chez soi avec une webcam et une connexion stable, sous surveillance à distance.',
    localisationTunisie: 'À domicile, partout en Tunisie',
  },
  {
    titre: 'Examens Linux Foundation en ligne',
    type: 'CENTRE_EXAMEN',
    url: 'https://training.linuxfoundation.org/certification-catalog/',
    description: 'Les examens KCNA, CKA et LFCS se passent exclusivement en ligne, sous surveillance à distance.',
    localisationTunisie: 'En ligne, partout en Tunisie',
  },
];

const BADGES = [
  { code: 'PREMIER_PAS', nom: 'Premier pas', description: 'Passer son premier examen blanc', icone: 'star' },
  { code: 'PREMIER_PARCOURS', nom: 'Cap fixé', description: 'Générer son premier parcours', icone: 'map' },
  { code: 'SERIE_7_JOURS', nom: 'Série de 7 jours', description: 'S’entraîner 7 jours de suite', icone: 'flame' },
  { code: 'DIX_EXAMENS', nom: '10 examens', description: 'Passer 10 examens blancs', icone: 'target' },
  { code: 'SCORE_PARFAIT', nom: 'Sans faute', description: 'Obtenir 100 % à un examen blanc', icone: 'trophy' },
  { code: 'PREMIERE_CERTIF', nom: 'Certifié', description: 'Valider sa première certification', icone: 'award' },
  {
    code: 'ASSOCIE_CLOUD',
    nom: 'Associé Cloud',
    description: 'Valider une certification cloud de niveau intermédiaire ou plus',
    icone: 'cloud',
  },
];

async function main() {
  console.log('🌱 Remplissage de la base CertiPath…');

  // Nettoyage dans l'ordre des dépendances
  await prisma.$transaction([
    prisma.messageContact.deleteMany(),
    prisma.badgeUtilisateur.deleteMany(),
    prisma.tentativeExamen.deleteMany(),
    prisma.avis.deleteMany(),
    prisma.etapeParcours.deleteMany(),
    prisma.parcours.deleteMany(),
    prisma.questionOption.deleteMany(),
    prisma.question.deleteMany(),
    prisma.ressource.deleteMany(),
    prisma.prerequis.deleteMany(),
    prisma.certification.deleteMany(),
    prisma.editeur.deleteMany(),
    prisma.badge.deleteMany(),
    prisma.utilisateur.deleteMany(),
  ]);

  const editeurs = new Map<string, number>();
  for (const e of EDITEURS) {
    const cree = await prisma.editeur.create({ data: e });
    editeurs.set(e.nom, cree.id);
  }

  const certifs = new Map<string, number>();
  for (const c of CERTIFICATIONS) {
    const { editeur, prerequis: _p, ...data } = c;
    const cree = await prisma.certification.create({ data: { ...data, editeurId: editeurs.get(editeur)! } });
    certifs.set(c.code, cree.id);
  }
  for (const c of CERTIFICATIONS) {
    for (const pre of c.prerequis ?? []) {
      await prisma.prerequis.create({
        data: { certificationId: certifs.get(c.code)!, prerequisId: certifs.get(pre)! },
      });
    }
  }

  let nbQuestions = 0;
  for (const [code, questions] of Object.entries(QUESTIONS)) {
    for (const q of questions) {
      await prisma.question.create({
        data: {
          certificationId: certifs.get(code)!,
          intitule: q.intitule,
          explications: q.explications,
          domaineSujet: q.theme,
          options: {
            create: [
              { texte: q.bonne, estCorrecte: true },
              ...q.mauvaises.map((texte) => ({ texte, estCorrecte: false })),
            ],
          },
        },
      });
      nbQuestions += 1;
    }
  }

  for (const r of RESSOURCES) {
    const { code, ...data } = r;
    await prisma.ressource.create({ data: { ...data, certificationId: code ? certifs.get(code)! : null } });
  }

  await prisma.badge.createMany({ data: BADGES });

  const admin = await prisma.utilisateur.create({
    data: {
      nom: 'Administrateur CertiPath',
      email: 'admin@certipath.tn',
      motDePasse: await bcrypt.hash('Admin123!', 12),
      role: Role.ADMIN,
      ecole: 'SUP’COM',
    },
  });
  const demo = await prisma.utilisateur.create({
    data: {
      nom: 'Étudiant Démo',
      email: 'demo@certipath.tn',
      motDePasse: await bcrypt.hash('Demo1234!', 12),
      role: Role.ETUDIANT,
      ecole: 'SUP’COM',
    },
  });

  await prisma.avis.createMany({
    data: [
      {
        utilisateurId: admin.id,
        certificationId: certifs.get('CLF-C02')!,
        note: 2,
        commentaire: 'Accessible avec un mois de révision régulière sur Skill Builder.',
        conseils: 'Faites plusieurs examens blancs et maîtrisez le modèle de responsabilité partagée.',
        estValide: true,
      },
      {
        utilisateurId: admin.id,
        certificationId: certifs.get('CCNA')!,
        note: 4,
        commentaire: 'Programme dense, surtout le subnetting et OSPF. Les labs Packet Tracer sont indispensables.',
        conseils: 'Entraînez-vous au calcul de sous-réseaux chaque jour.',
        estValide: true,
      },
      {
        utilisateurId: demo.id,
        certificationId: certifs.get('AZ-900')!,
        note: 2,
        commentaire: 'Très bonne introduction au cloud, Microsoft Learn suffit largement.',
        conseils: null,
        estValide: false,
      },
    ],
  });

  await prisma.messageContact.create({
    data: {
      nom: 'Étudiant Démo',
      email: 'demo@certipath.tn',
      sujet: 'SUGGESTION',
      message: 'Serait-il possible d’ajouter des examens blancs pour le CCNP Enterprise ? Merci pour la plateforme !',
    },
  });

  console.log(
    `✅ ${EDITEURS.length} éditeurs, ${CERTIFICATIONS.length} certifications, ${nbQuestions} questions, ${RESSOURCES.length} ressources, ${BADGES.length} badges`,
  );
  console.log('👤 Admin : admin@certipath.tn / Admin123!');
  console.log('👤 Démo  : demo@certipath.tn / Demo1234!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
