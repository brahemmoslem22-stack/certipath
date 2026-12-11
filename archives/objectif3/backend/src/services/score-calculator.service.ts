import { Niveau, StatutEtape, type Badge, type Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import type { ReponseExamen } from '../types';

/** Nombre de tentatives récentes prises en compte pour le score de préparation. */
const TENTATIVES_PRISES_EN_COMPTE = 5;
/** À partir de ce nombre de tentatives, le score n'est plus pénalisé. */
const TENTATIVES_POUR_CONFIANCE = 3;

/** Codes stables des badges (créés par le script de seed). */
export const CODES_BADGES = {
  PREMIER_PAS: 'PREMIER_PAS',
  SERIE_7_JOURS: 'SERIE_7_JOURS',
  DIX_EXAMENS: 'DIX_EXAMENS',
  SCORE_PARFAIT: 'SCORE_PARFAIT',
  PREMIER_PARCOURS: 'PREMIER_PARCOURS',
  PREMIERE_CERTIF: 'PREMIERE_CERTIF',
  ASSOCIE_CLOUD: 'ASSOCIE_CLOUD',
} as const;

// ---------------------------------------------------------------------
// Correction d'un examen blanc
// ---------------------------------------------------------------------

export interface CorrectionQuestion {
  questionId: number;
  intitule: string;
  domaineSujet: string;
  explications: string;
  optionChoisieId: number | null;
  optionCorrecteId: number;
  estCorrecte: boolean;
  options: { id: number; texte: string }[];
}

export interface ResultatCorrection {
  scorePourcentage: number;
  bonnesReponses: number;
  totalQuestions: number;
  corrections: CorrectionQuestion[];
  /** Taux de réussite par thème, pour cibler les révisions. */
  parTheme: { theme: string; bonnes: number; total: number; pourcentage: number }[];
}

type QuestionAvecOptions = Prisma.QuestionGetPayload<{ include: { options: true } }>;

/** Corrige les réponses côté serveur : le client ne connaît jamais les bonnes réponses. */
export function corrigerExamen(questions: QuestionAvecOptions[], reponses: ReponseExamen[]): ResultatCorrection {
  const reponseParQuestion = new Map(reponses.map((r) => [r.questionId, r.optionId]));
  const themes = new Map<string, { bonnes: number; total: number }>();
  let bonnes = 0;

  const corrections: CorrectionQuestion[] = questions.map((q) => {
    const correcte = q.options.find((o) => o.estCorrecte);
    const choisie = reponseParQuestion.get(q.id) ?? null;
    const estCorrecte = correcte !== undefined && choisie === correcte.id;
    if (estCorrecte) bonnes += 1;

    const theme = themes.get(q.domaineSujet) ?? { bonnes: 0, total: 0 };
    theme.total += 1;
    if (estCorrecte) theme.bonnes += 1;
    themes.set(q.domaineSujet, theme);

    return {
      questionId: q.id,
      intitule: q.intitule,
      domaineSujet: q.domaineSujet,
      explications: q.explications,
      optionChoisieId: choisie,
      optionCorrecteId: correcte?.id ?? -1,
      estCorrecte,
      options: q.options.map((o) => ({ id: o.id, texte: o.texte })),
    };
  });

  const total = questions.length;
  return {
    scorePourcentage: total === 0 ? 0 : Math.round((bonnes / total) * 100),
    bonnesReponses: bonnes,
    totalQuestions: total,
    corrections,
    parTheme: [...themes.entries()]
      .map(([theme, t]) => ({ theme, ...t, pourcentage: Math.round((t.bonnes / t.total) * 100) }))
      .sort((a, b) => a.pourcentage - b.pourcentage),
  };
}

// ---------------------------------------------------------------------
// Score de préparation
// ---------------------------------------------------------------------

/**
 * Score de préparation (0 à 100) à partir des scores des tentatives, de la plus ancienne à la plus récente.
 *
 * - Moyenne pondérée des 5 dernières tentatives : la plus récente compte 5 fois, la plus ancienne 1 fois.
 * - Facteur de confiance : avec moins de 3 tentatives, le score est réduit (×0,8 pour 1, ×0,9 pour 2),
 *   car un seul bon résultat ne suffit pas à affirmer qu'on est prêt.
 */
export function calculerScorePreparation(scoresChronologiques: number[]): number {
  const recents = scoresChronologiques.slice(-TENTATIVES_PRISES_EN_COMPTE);
  if (recents.length === 0) return 0;

  let sommePonderee = 0;
  let sommePoids = 0;
  recents.forEach((score, index) => {
    const poids = index + 1;
    sommePonderee += score * poids;
    sommePoids += poids;
  });

  const moyenne = sommePonderee / sommePoids;
  const confiance = Math.min(1, 0.7 + (0.1 * recents.length));
  const facteur = recents.length >= TENTATIVES_POUR_CONFIANCE ? 1 : confiance;
  return Math.max(0, Math.min(100, Math.round(moyenne * facteur)));
}

/** Score de préparation d'un utilisateur pour une certification, calculé depuis la base. */
export async function scorePreparationUtilisateur(utilisateurId: number, certificationId: number): Promise<number> {
  const tentatives = await prisma.tentativeExamen.findMany({
    where: { utilisateurId, certificationId },
    orderBy: { datePassage: 'desc' },
    take: TENTATIVES_PRISES_EN_COMPTE,
    select: { scorePourcentage: true },
  });
  return calculerScorePreparation(tentatives.reverse().map((t) => t.scorePourcentage));
}

/** Met à jour le score de préparation de toutes les étapes de parcours concernées. */
export async function mettreAJourScoresEtapes(utilisateurId: number, certificationId: number): Promise<number> {
  const score = await scorePreparationUtilisateur(utilisateurId, certificationId);
  await prisma.etapeParcours.updateMany({
    where: { certificationId, parcours: { utilisateurId } },
    data: { scorePreparation: score },
  });
  return score;
}

// ---------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------

/** Plus longue série de jours consécutifs (calendrier UTC) avec au moins une tentative. */
export function plusLongueSerieJours(dates: Date[]): number {
  if (dates.length === 0) return 0;
  const jours = [...new Set(dates.map((d) => Math.floor(d.getTime() / 86_400_000)))].sort((a, b) => a - b);
  let meilleure = 1;
  let courante = 1;
  for (let i = 1; i < jours.length; i += 1) {
    courante = jours[i] === jours[i - 1] + 1 ? courante + 1 : 1;
    meilleure = Math.max(meilleure, courante);
  }
  return meilleure;
}

/**
 * Vérifie toutes les règles et attribue les badges manquants.
 * Retourne uniquement les badges nouvellement obtenus.
 */
export async function attribuerBadges(utilisateurId: number): Promise<Badge[]> {
  const [badges, dejaObtenus, tentatives, nbParcours, etapesReussies] = await Promise.all([
    prisma.badge.findMany(),
    prisma.badgeUtilisateur.findMany({ where: { utilisateurId }, select: { badgeId: true } }),
    prisma.tentativeExamen.findMany({
      where: { utilisateurId },
      select: { scorePourcentage: true, datePassage: true },
    }),
    prisma.parcours.count({ where: { utilisateurId } }),
    prisma.etapeParcours.findMany({
      where: { statut: StatutEtape.REUSSIE, parcours: { utilisateurId } },
      select: { certification: { select: { domaine: true, niveau: true } } },
    }),
  ]);

  const obtenus = new Set(dejaObtenus.map((b) => b.badgeId));
  const regles: Record<string, boolean> = {
    [CODES_BADGES.PREMIER_PAS]: tentatives.length >= 1,
    [CODES_BADGES.DIX_EXAMENS]: tentatives.length >= 10,
    [CODES_BADGES.SCORE_PARFAIT]: tentatives.some((t) => t.scorePourcentage === 100),
    [CODES_BADGES.SERIE_7_JOURS]: plusLongueSerieJours(tentatives.map((t) => t.datePassage)) >= 7,
    [CODES_BADGES.PREMIER_PARCOURS]: nbParcours >= 1,
    [CODES_BADGES.PREMIERE_CERTIF]: etapesReussies.length >= 1,
    [CODES_BADGES.ASSOCIE_CLOUD]: etapesReussies.some(
      (e) => e.certification.domaine === 'CLOUD' && e.certification.niveau !== Niveau.DEBUTANT,
    ),
  };

  const nouveaux = badges.filter((b) => regles[b.code] === true && !obtenus.has(b.id));
  if (nouveaux.length > 0) {
    await prisma.badgeUtilisateur.createMany({
      data: nouveaux.map((b) => ({ utilisateurId, badgeId: b.id })),
      skipDuplicates: true,
    });
  }
  return nouveaux;
}
