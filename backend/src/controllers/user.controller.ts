import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { StatutEtape } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../middlewares/error.middleware';
import { utilisateurPublic } from './auth.controller';
import { scorePreparationUtilisateur } from '../services/score-calculator.service';

/** Une expiration est signalée « bientôt » sous ce délai. */
const ALERTE_EXPIRATION_MOIS = 6;

const profilSchema = z.object({
  nom: z.string().trim().min(2).max(120).optional(),
  ecole: z.string().trim().max(120).nullable().optional(),
});

const motDePasseSchema = z.object({
  actuel: z.string().min(1),
  nouveau: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .regex(/[A-Za-z]/, 'Au moins une lettre')
    .regex(/\d/, 'Au moins un chiffre'),
});

function ajouterAnnees(date: Date, annees: number): Date {
  const d = new Date(date);
  d.setFullYear(d.getFullYear() + annees);
  return d;
}

function debutSemaine(): Date {
  const d = new Date();
  const jour = (d.getDay() + 6) % 7; // lundi = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - jour);
  return d;
}

export async function tableauDeBord(req: Request, res: Response) {
  const utilisateurId = req.user!.id;

  const [utilisateur, parcoursActif, tentatives, badges, obtenus, etapesReussies] = await Promise.all([
    prisma.utilisateur.findUnique({ where: { id: utilisateurId } }),
    prisma.parcours.findFirst({
      where: { utilisateurId },
      orderBy: { dateCreation: 'desc' },
      include: {
        etapes: {
          orderBy: { ordre: 'asc' },
          include: { certification: { include: { editeur: { select: { id: true, nom: true } } } } },
        },
      },
    }),
    prisma.tentativeExamen.findMany({
      where: { utilisateurId },
      orderBy: { datePassage: 'asc' },
      include: { certification: { select: { id: true, nom: true, code: true } } },
    }),
    prisma.badge.findMany({ orderBy: { id: 'asc' } }),
    prisma.badgeUtilisateur.findMany({ where: { utilisateurId } }),
    prisma.etapeParcours.findMany({
      where: { statut: StatutEtape.REUSSIE, parcours: { utilisateurId } },
      include: { certification: { select: { id: true, nom: true, code: true, validiteAns: true } } },
      orderBy: { dateReussite: 'desc' },
    }),
  ]);
  if (!utilisateur) throw AppError.unauthorized('Compte introuvable');

  // Certifications réussies, sans doublon si elles figurent dans plusieurs parcours
  const reussiesParCertif = new Map<number, (typeof etapesReussies)[number]>();
  for (const e of etapesReussies) {
    if (!reussiesParCertif.has(e.certificationId)) reussiesParCertif.set(e.certificationId, e);
  }

  const maintenant = new Date();
  const seuilAlerte = new Date();
  seuilAlerte.setMonth(seuilAlerte.getMonth() + ALERTE_EXPIRATION_MOIS);

  const rappels = [...reussiesParCertif.values()]
    .filter((e) => e.certification.validiteAns !== null && e.dateReussite !== null)
    .map((e) => {
      const expiration = ajouterAnnees(e.dateReussite as Date, e.certification.validiteAns as number);
      return {
        certificationId: e.certificationId,
        nom: e.certification.nom,
        code: e.certification.code,
        dateReussite: e.dateReussite,
        dateExpiration: expiration,
        expiree: expiration < maintenant,
        bientot: expiration >= maintenant && expiration <= seuilAlerte,
      };
    })
    .sort((a, b) => a.dateExpiration.getTime() - b.dateExpiration.getTime());

  const etapeEnCours = parcoursActif?.etapes.find((e) => e.statut === StatutEtape.EN_PREPARATION) ?? null;
  // Courbe : certification en cours si elle a déjà des tentatives, sinon la dernière travaillée
  const etapeAvecTentatives =
    etapeEnCours && tentatives.some((t) => t.certificationId === etapeEnCours.certificationId);
  const certifSuivie = etapeAvecTentatives
    ? (etapeEnCours as NonNullable<typeof etapeEnCours>).certificationId
    : (tentatives.at(-1)?.certificationId ?? null);

  const evolution = tentatives
    .filter((t) => t.certificationId === certifSuivie)
    .slice(-8)
    .map((t) => ({ date: t.datePassage, score: t.scorePourcentage }));

  const lundi = debutSemaine();
  const tentativesSemaine = tentatives.filter((t) => t.datePassage >= lundi);
  const minutesSemaine = Math.round(tentativesSemaine.reduce((s, t) => s + t.dureeSecondes, 0) / 60);

  const obtenusParBadge = new Map(obtenus.map((b) => [b.badgeId, b.dateObtention]));

  res.json({
    utilisateur: utilisateurPublic(utilisateur),
    indicateurs: {
      certificationsObtenues: reussiesParCertif.size,
      certificationsParcours: parcoursActif?.etapes.length ?? 0,
      scoreMoyen: tentatives.length
        ? Math.round(tentatives.reduce((s, t) => s + t.scorePourcentage, 0) / tentatives.length)
        : null,
      nbTentatives: tentatives.length,
      examensCetteSemaine: tentativesSemaine.length,
      minutesCetteSemaine: minutesSemaine,
      objectifHeuresSemaine: parcoursActif?.heuresSemaine ?? null,
    },
    parcoursActif,
    etapeEnCours: etapeEnCours
      ? {
          etapeId: etapeEnCours.id,
          certificationId: etapeEnCours.certificationId,
          nom: etapeEnCours.certification.nom,
          scorePreparation: await scorePreparationUtilisateur(utilisateurId, etapeEnCours.certificationId),
        }
      : null,
    evolution: {
      certification: tentatives.find((t) => t.certificationId === certifSuivie)?.certification ?? null,
      points: evolution,
    },
    dernieresTentatives: [...tentatives].reverse().slice(0, 5),
    badges: badges.map((b) => ({
      ...b,
      obtenu: obtenusParBadge.has(b.id),
      dateObtention: obtenusParBadge.get(b.id) ?? null,
    })),
    rappels,
  });
}

export async function mesBadges(req: Request, res: Response) {
  const [badges, obtenus] = await Promise.all([
    prisma.badge.findMany({ orderBy: { id: 'asc' } }),
    prisma.badgeUtilisateur.findMany({ where: { utilisateurId: req.user!.id } }),
  ]);
  const parBadge = new Map(obtenus.map((b) => [b.badgeId, b.dateObtention]));
  res.json(badges.map((b) => ({ ...b, obtenu: parBadge.has(b.id), dateObtention: parBadge.get(b.id) ?? null })));
}

export async function modifierProfil(req: Request, res: Response) {
  const data = profilSchema.parse(req.body);
  const utilisateur = await prisma.utilisateur.update({
    where: { id: req.user!.id },
    data: {
      ...(data.nom !== undefined ? { nom: data.nom } : {}),
      ...(data.ecole !== undefined ? { ecole: data.ecole || null } : {}),
    },
  });
  res.json(utilisateurPublic(utilisateur));
}

/** Suppression de son propre compte (confirmation par mot de passe) ; les données liées sont supprimées en cascade. */
export async function supprimerMonCompte(req: Request, res: Response) {
  const { motDePasse } = z.object({ motDePasse: z.string().min(1, 'Mot de passe requis') }).parse(req.body);
  const utilisateur = await prisma.utilisateur.findUnique({ where: { id: req.user!.id } });
  if (!utilisateur || !(await bcrypt.compare(motDePasse, utilisateur.motDePasse))) {
    throw AppError.badRequest('Mot de passe incorrect');
  }
  if (utilisateur.role === 'ADMIN' && (await prisma.utilisateur.count({ where: { role: 'ADMIN' } })) <= 1) {
    throw AppError.badRequest('Impossible de supprimer le dernier compte administrateur');
  }
  await prisma.utilisateur.delete({ where: { id: utilisateur.id } });
  res.status(204).send();
}

export async function changerMotDePasse(req: Request, res: Response) {
  const { actuel, nouveau } = motDePasseSchema.parse(req.body);
  const utilisateur = await prisma.utilisateur.findUnique({ where: { id: req.user!.id } });
  if (!utilisateur || !(await bcrypt.compare(actuel, utilisateur.motDePasse))) {
    throw AppError.badRequest('Mot de passe actuel incorrect');
  }
  await prisma.utilisateur.update({
    where: { id: utilisateur.id },
    data: { motDePasse: await bcrypt.hash(nouveau, 12) },
  });
  res.status(204).send();
}
