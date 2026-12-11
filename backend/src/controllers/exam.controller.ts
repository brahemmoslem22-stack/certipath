import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db';
import { AppError, parseId } from '../middlewares/error.middleware';
import { attribuerBadges, corrigerExamen, mettreAJourScoresEtapes } from '../services/score-calculator.service';

/** Nombre de questions par examen blanc (ou moins si la banque est plus petite). */
const QUESTIONS_PAR_EXAMEN = 20;
/** Temps accordé par question, en secondes. */
const SECONDES_PAR_QUESTION = 75;

const soumissionSchema = z.object({
  questionIds: z.array(z.number().int().positive()).min(1).max(100),
  reponses: z
    .array(z.object({ questionId: z.number().int().positive(), optionId: z.number().int().positive().nullable() }))
    .max(100),
  dureeSecondes: z
    .number()
    .int()
    .min(0)
    .max(6 * 3600),
});

const historiqueSchema = z.object({
  certificationId: z.coerce.number().int().positive().optional(),
});

/** Mélange de Fisher–Yates (copie). */
function melanger<T>(tableau: T[]): T[] {
  const copie = [...tableau];
  for (let i = copie.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/**
 * Prépare un examen blanc : questions tirées au hasard, options mélangées,
 * et SANS l'information « estCorrecte » (la correction se fait côté serveur).
 */
export async function demarrerExamen(req: Request, res: Response) {
  const certificationId = parseId(req.params.certificationId, 'certificationId');
  const certification = await prisma.certification.findUnique({
    where: { id: certificationId },
    select: { id: true, nom: true, code: true, niveau: true, editeur: { select: { nom: true } } },
  });
  if (!certification) throw AppError.notFound('Certification introuvable');

  const questions = await prisma.question.findMany({
    where: { certificationId },
    include: { options: { select: { id: true, texte: true } } },
  });
  if (questions.length === 0) {
    throw AppError.notFound('Aucune question n’est encore disponible pour cette certification');
  }

  const selection = melanger(questions).slice(0, QUESTIONS_PAR_EXAMEN);
  res.json({
    certification,
    dureeLimiteSecondes: selection.length * SECONDES_PAR_QUESTION,
    questions: selection.map((q) => ({
      id: q.id,
      intitule: q.intitule,
      domaineSujet: q.domaineSujet,
      options: melanger(q.options),
    })),
  });
}

export async function soumettreTentative(req: Request, res: Response) {
  const certificationId = parseId(req.params.certificationId, 'certificationId');
  const utilisateurId = req.user!.id;
  const { questionIds, reponses, dureeSecondes } = soumissionSchema.parse(req.body);

  const idsUniques = [...new Set(questionIds)];
  const questions = await prisma.question.findMany({
    where: { id: { in: idsUniques }, certificationId },
    include: { options: { orderBy: { id: 'asc' } } },
  });
  if (questions.length !== idsUniques.length) {
    throw AppError.badRequest('Certaines questions n’appartiennent pas à cet examen');
  }

  // On conserve l'ordre de présentation des questions
  const ordre = new Map(idsUniques.map((id, i) => [id, i]));
  questions.sort((a, b) => (ordre.get(a.id) ?? 0) - (ordre.get(b.id) ?? 0));

  const resultat = corrigerExamen(questions, reponses);

  const tentative = await prisma.tentativeExamen.create({
    data: { utilisateurId, certificationId, scorePourcentage: resultat.scorePourcentage, dureeSecondes },
  });

  const scorePreparation = await mettreAJourScoresEtapes(utilisateurId, certificationId);
  const nouveauxBadges = await attribuerBadges(utilisateurId);

  res.status(201).json({
    tentativeId: tentative.id,
    datePassage: tentative.datePassage,
    dureeSecondes,
    scorePreparation,
    nouveauxBadges,
    ...resultat,
  });
}

export async function historiqueTentatives(req: Request, res: Response) {
  const { certificationId } = historiqueSchema.parse(req.query);
  const tentatives = await prisma.tentativeExamen.findMany({
    where: { utilisateurId: req.user!.id, ...(certificationId ? { certificationId } : {}) },
    orderBy: { datePassage: 'desc' },
    take: 50,
    include: { certification: { select: { id: true, nom: true, code: true } } },
  });
  res.json(tentatives);
}
