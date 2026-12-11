import { type Niveau, StatutEtape } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../middlewares/error.middleware';
import type {
  CertificationExclue,
  EtapeGeneree,
  NoeudCertification,
  ParcoursGenere,
  ReponsesQuestionnaire,
} from '../types';

/**
 * Nombre d'heures de révision hebdomadaires pour lequel la durée
 * « dureeMois » d'une certification est donnée dans le catalogue.
 */
export const HEURES_REFERENCE = 6;

/** Durée minimale de préparation d'une certification, en mois. */
const DUREE_MINIMALE_MOIS = 0.5;

export const RANG_NIVEAU: Record<Niveau, number> = {
  DEBUTANT: 0,
  INTERMEDIAIRE: 1,
  AVANCE: 2,
};

/**
 * Durée de préparation ajustée au temps disponible de l'étudiant.
 * Exemple : 2 mois à 6 h/sem deviennent 4 mois à 3 h/sem.
 */
export function ajusterDuree(dureeMois: number, heuresSemaine: number): number {
  const ajustee = (dureeMois * HEURES_REFERENCE) / Math.max(1, heuresSemaine);
  return Math.max(DUREE_MINIMALE_MOIS, Math.round(ajustee * 10) / 10);
}

/**
 * Sélectionne les certifications « cibles » : celles du domaine visé,
 * du niveau de l'étudiant jusqu'à un niveau au-dessus.
 * Les certifications plus faciles que son niveau sont considérées acquises.
 */
function selectionnerCibles(noeuds: NoeudCertification[], reponses: ReponsesQuestionnaire): NoeudCertification[] {
  const rangEtudiant = RANG_NIVEAU[reponses.niveau];
  return noeuds.filter(
    (n) =>
      n.domaine === reponses.domaine &&
      RANG_NIVEAU[n.niveau] >= rangEtudiant &&
      RANG_NIVEAU[n.niveau] <= rangEtudiant + 1,
  );
}

/**
 * Ajoute récursivement les prérequis nécessaires (même hors domaine,
 * ex. Linux avant Kubernetes), sauf ceux déjà acquis vu le niveau.
 */
function fermeturePrerequis(
  cibles: NoeudCertification[],
  parId: Map<number, NoeudCertification>,
  rangEtudiant: number,
): Set<number> {
  const inclus = new Set<number>();
  const pile = cibles.map((c) => c.id);

  while (pile.length > 0) {
    const id = pile.pop() as number;
    if (inclus.has(id)) continue;
    inclus.add(id);
    const noeud = parId.get(id);
    if (!noeud) continue;
    for (const preId of noeud.prerequisIds) {
      const pre = parId.get(preId);
      if (!pre) continue;
      const dejaAcquis = RANG_NIVEAU[pre.niveau] < rangEtudiant;
      if (!dejaAcquis && !inclus.has(preId)) pile.push(preId);
    }
  }
  return inclus;
}

/**
 * Tri topologique (algorithme de Kahn) du sous-graphe retenu.
 * À égalité, on place d'abord le niveau le plus bas puis le coût le plus faible.
 * Lève une erreur si le graphe contient un cycle.
 */
export function triTopologique(ids: Set<number>, parId: Map<number, NoeudCertification>): NoeudCertification[] {
  const degreEntrant = new Map<number, number>();
  const successeurs = new Map<number, number[]>();

  for (const id of ids) {
    degreEntrant.set(id, 0);
    successeurs.set(id, []);
  }
  for (const id of ids) {
    const noeud = parId.get(id) as NoeudCertification;
    for (const preId of noeud.prerequisIds) {
      if (!ids.has(preId)) continue; // prérequis déjà acquis : pas d'arête
      degreEntrant.set(id, (degreEntrant.get(id) ?? 0) + 1);
      successeurs.get(preId)?.push(id);
    }
  }

  const comparer = (a: number, b: number) => {
    const na = parId.get(a) as NoeudCertification;
    const nb = parId.get(b) as NoeudCertification;
    return RANG_NIVEAU[na.niveau] - RANG_NIVEAU[nb.niveau] || na.coutTND - nb.coutTND || na.id - nb.id;
  };

  const disponibles = [...ids].filter((id) => degreEntrant.get(id) === 0).sort(comparer);
  const ordre: NoeudCertification[] = [];

  while (disponibles.length > 0) {
    const id = disponibles.shift() as number;
    ordre.push(parId.get(id) as NoeudCertification);
    for (const suivant of successeurs.get(id) ?? []) {
      const degre = (degreEntrant.get(suivant) ?? 0) - 1;
      degreEntrant.set(suivant, degre);
      if (degre === 0) {
        disponibles.push(suivant);
        disponibles.sort(comparer);
      }
    }
  }

  if (ordre.length !== ids.size) {
    throw new AppError(500, 'Le graphe des prérequis contient un cycle : vérifiez les données du catalogue');
  }
  return ordre;
}

/**
 * Vrai si donner les prérequis « nouveauxPrerequis » à la certification « certificationId »
 * créerait une dépendance circulaire dans le graphe existant (fonction pure, testable).
 */
export function contientCycle(
  liens: { certificationId: number; prerequisId: number }[],
  certificationId: number,
  nouveauxPrerequis: number[],
): boolean {
  if (nouveauxPrerequis.includes(certificationId)) return true;

  const graphe = new Map<number, number[]>();
  for (const l of liens) {
    if (l.certificationId === certificationId) continue; // remplacés par les nouveaux
    graphe.set(l.certificationId, [...(graphe.get(l.certificationId) ?? []), l.prerequisId]);
  }
  graphe.set(certificationId, nouveauxPrerequis);

  // Cycle si, en suivant les prérequis depuis les nouveaux, on revient à certificationId.
  const vus = new Set<number>();
  const pile = [...nouveauxPrerequis];
  while (pile.length > 0) {
    const id = pile.pop() as number;
    if (id === certificationId) return true;
    if (vus.has(id)) continue;
    vus.add(id);
    pile.push(...(graphe.get(id) ?? []));
  }
  return false;
}

/** Version base de données de contientCycle, utilisée par le back-office. */
export async function creeraitUnCycle(certificationId: number, nouveauxPrerequis: number[]): Promise<boolean> {
  const liens = await prisma.prerequis.findMany({ select: { certificationId: true, prerequisId: true } });
  return contientCycle(liens, certificationId, nouveauxPrerequis);
}

/** Charge le catalogue sous forme de nœuds du graphe. */
async function chargerGraphe(): Promise<NoeudCertification[]> {
  const certifications = await prisma.certification.findMany({
    include: { prerequis: { select: { prerequisId: true } } },
  });
  return certifications.map((c) => ({
    id: c.id,
    nom: c.nom,
    code: c.code,
    niveau: c.niveau,
    domaine: c.domaine,
    dureeMois: c.dureeMois,
    coutTND: c.coutTND,
    prerequisIds: c.prerequis.map((p) => p.prerequisId),
  }));
}

/**
 * Construit le parcours optimal à partir du graphe et des réponses (fonction pure, testable).
 *
 * 1. Cibles : certifications du domaine, du niveau de l'étudiant à un niveau au-dessus.
 * 2. Fermeture : ajout des prérequis non acquis (graphe orienté acyclique).
 * 3. Tri topologique : ordre de passage respectant tous les prérequis.
 * 4. Budget : on parcourt l'ordre obtenu ; une certification qui dépasse le budget
 *    est exclue, ainsi que toutes celles qui en dépendent.
 * 5. Totaux : coût en TND et durée ajustée aux heures disponibles.
 */
export function construireParcours(noeuds: NoeudCertification[], reponses: ReponsesQuestionnaire): ParcoursGenere {
  const parId = new Map(noeuds.map((n) => [n.id, n]));
  const rangEtudiant = RANG_NIVEAU[reponses.niveau];

  const cibles = selectionnerCibles(noeuds, reponses);
  if (cibles.length === 0) {
    throw AppError.notFound('Aucune certification ne correspond à ce domaine et à ce niveau pour le moment');
  }

  const inclus = fermeturePrerequis(cibles, parId, rangEtudiant);
  const ordre = triTopologique(inclus, parId);

  const exclusIds = new Set<number>();
  const exclues: CertificationExclue[] = [];
  const retenues: NoeudCertification[] = [];
  let budgetRestant = reponses.budgetMaxTND;

  for (const noeud of ordre) {
    const prerequisExclu = noeud.prerequisIds.some((id) => exclusIds.has(id));
    if (prerequisExclu) {
      exclusIds.add(noeud.id);
      exclues.push({ certificationId: noeud.id, nom: noeud.nom, raison: 'PREREQUIS_EXCLU' });
      continue;
    }
    if (noeud.coutTND > budgetRestant) {
      exclusIds.add(noeud.id);
      exclues.push({ certificationId: noeud.id, nom: noeud.nom, raison: 'BUDGET' });
      continue;
    }
    budgetRestant -= noeud.coutTND;
    retenues.push(noeud);
  }

  const etapes: EtapeGeneree[] = retenues.map((n, index) => ({
    ordre: index + 1,
    certificationId: n.id,
    nom: n.nom,
    code: n.code,
    niveau: n.niveau,
    domaine: n.domaine,
    coutTND: n.coutTND,
    dureeMoisAjustee: ajusterDuree(n.dureeMois, reponses.heuresSemaine),
    statut: index === 0 ? StatutEtape.EN_PREPARATION : StatutEtape.A_VENIR,
  }));

  const coutTotalTND = etapes.reduce((somme, e) => somme + e.coutTND, 0);
  const dureeTotaleMois = Math.round(etapes.reduce((somme, e) => somme + e.dureeMoisAjustee, 0) * 10) / 10;

  return { reponses, etapes, exclues, coutTotalTND, dureeTotaleMois };
}

/** Génère le parcours à partir du catalogue en base. */
export async function genererParcours(reponses: ReponsesQuestionnaire): Promise<ParcoursGenere> {
  return construireParcours(await chargerGraphe(), reponses);
}
