import type { Request, Response } from 'express';
import { z } from 'zod';
import { Domaine, Niveau, Role, StatutEtape } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError, parseId } from '../middlewares/error.middleware';
import { genererParcours } from '../services/parcours-generator.service';
import { attribuerBadges, scorePreparationUtilisateur } from '../services/score-calculator.service';

const questionnaireSchema = z.object({
  niveau: z.nativeEnum(Niveau),
  domaine: z.nativeEnum(Domaine),
  budgetMaxTND: z.coerce.number().int().min(0).max(100_000),
  heuresSemaine: z.coerce.number().int().min(1, 'Au moins 1 heure par semaine').max(60),
});

const statutSchema = z.object({ statut: z.nativeEnum(StatutEtape) });

const includeParcours = {
  etapes: {
    orderBy: { ordre: 'asc' as const },
    include: {
      certification: {
        include: {
          editeur: { select: { id: true, nom: true } },
          ressources: { where: { type: { not: 'CENTRE_EXAMEN' as const } }, take: 4 },
          _count: { select: { questions: true } },
        },
      },
    },
  },
};

/** Charge un parcours et vérifie qu'il appartient à l'utilisateur (ou que c'est un admin). */
async function chargerParcoursAutorise(id: number, req: Request) {
  const parcours = await prisma.parcours.findUnique({ where: { id }, include: includeParcours });
  if (!parcours) throw AppError.notFound('Parcours introuvable');
  if (parcours.utilisateurId !== req.user!.id && req.user!.role !== Role.ADMIN) {
    throw AppError.forbidden('Ce parcours ne vous appartient pas');
  }
  return parcours;
}

/**
 * Garantit qu'une seule étape est « en préparation » : la première non réussie.
 * Appelée après chaque changement de statut.
 */
async function normaliserStatuts(parcoursId: number): Promise<void> {
  const etapes = await prisma.etapeParcours.findMany({ where: { parcoursId }, orderBy: { ordre: 'asc' } });
  const premiere = etapes.find((e) => e.statut !== StatutEtape.REUSSIE);
  await prisma.$transaction(
    etapes
      .filter((e) => e.statut !== StatutEtape.REUSSIE)
      .map((e) =>
        prisma.etapeParcours.update({
          where: { id: e.id },
          data: { statut: e.id === premiere?.id ? StatutEtape.EN_PREPARATION : StatutEtape.A_VENIR },
        }),
      ),
  );
}

/**
 * Génère un parcours.
 * - Visiteur : renvoie un aperçu, sans l'enregistrer.
 * - Membre connecté : enregistre le parcours et ses étapes.
 */
export async function generer(req: Request, res: Response) {
  const reponses = questionnaireSchema.parse(req.body);
  const resultat = await genererParcours(reponses);

  if (resultat.etapes.length === 0) {
    throw new AppError(
      422,
      'Votre budget ne permet aucune certification de ce parcours. Augmentez-le ou consultez les ressources gratuites.',
      {
        exclues: resultat.exclues,
      },
    );
  }

  if (!req.user) {
    res.json({ enregistre: false, apercu: resultat });
    return;
  }

  const utilisateurId = req.user.id;
  const scores = await Promise.all(
    resultat.etapes.map((e) => scorePreparationUtilisateur(utilisateurId, e.certificationId)),
  );

  const parcours = await prisma.parcours.create({
    data: {
      utilisateurId,
      domaine: reponses.domaine,
      niveauInitial: reponses.niveau,
      budgetMaxTND: reponses.budgetMaxTND,
      heuresSemaine: reponses.heuresSemaine,
      coutTotalTND: resultat.coutTotalTND,
      dureeTotaleMois: resultat.dureeTotaleMois,
      etapes: {
        create: resultat.etapes.map((e, i) => ({
          certificationId: e.certificationId,
          ordre: e.ordre,
          statut: e.statut,
          scorePreparation: scores[i],
        })),
      },
    },
    include: includeParcours,
  });

  const nouveauxBadges = await attribuerBadges(utilisateurId);
  res.status(201).json({ enregistre: true, parcours, exclues: resultat.exclues, nouveauxBadges });
}

export async function mesParcours(req: Request, res: Response) {
  const parcours = await prisma.parcours.findMany({
    where: { utilisateurId: req.user!.id },
    orderBy: { dateCreation: 'desc' },
    include: {
      etapes: {
        orderBy: { ordre: 'asc' },
        select: { statut: true, certification: { select: { id: true, nom: true, code: true } } },
      },
    },
  });
  res.json(
    parcours.map((p) => ({
      ...p,
      nbEtapes: p.etapes.length,
      nbReussies: p.etapes.filter((e) => e.statut === StatutEtape.REUSSIE).length,
    })),
  );
}

export async function detailParcours(req: Request, res: Response) {
  const parcours = await chargerParcoursAutorise(parseId(req.params.id), req);
  res.json(parcours);
}

export async function changerStatutEtape(req: Request, res: Response) {
  const parcoursId = parseId(req.params.id);
  const etapeId = parseId(req.params.etapeId, 'etapeId');
  const { statut } = statutSchema.parse(req.body);

  const parcours = await chargerParcoursAutorise(parcoursId, req);
  const etape = parcours.etapes.find((e) => e.id === etapeId);
  if (!etape) throw AppError.notFound('Étape introuvable dans ce parcours');

  if (statut === StatutEtape.REUSSIE) {
    // On ne valide pas une certification si ses prérequis présents dans le parcours ne le sont pas
    const prerequis = await prisma.prerequis.findMany({
      where: { certificationId: etape.certificationId },
      select: { prerequisId: true },
    });
    const bloquante = parcours.etapes.find(
      (e) => prerequis.some((p) => p.prerequisId === e.certificationId) && e.statut !== StatutEtape.REUSSIE,
    );
    if (bloquante) {
      throw AppError.badRequest(`Validez d’abord le prérequis « ${bloquante.certification.nom} »`);
    }
  }

  await prisma.etapeParcours.update({
    where: { id: etapeId },
    data: {
      // Un retour en arrière est ramené à « à venir » ; normaliserStatuts choisit l'étape en cours
      statut: statut === StatutEtape.REUSSIE ? StatutEtape.REUSSIE : StatutEtape.A_VENIR,
      dateReussite: statut === StatutEtape.REUSSIE ? new Date() : null,
    },
  });
  await normaliserStatuts(parcoursId);

  const nouveauxBadges = await attribuerBadges(parcours.utilisateurId);
  const misAJour = await chargerParcoursAutorise(parcoursId, req);
  res.json({ parcours: misAJour, nouveauxBadges });
}

export async function supprimerParcours(req: Request, res: Response) {
  const parcours = await chargerParcoursAutorise(parseId(req.params.id), req);
  await prisma.parcours.delete({ where: { id: parcours.id } });
  res.status(204).send();
}
