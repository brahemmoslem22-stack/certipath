import type { Request, Response } from 'express';
import { z } from 'zod';
import { Domaine, Niveau, type Prisma, Role, TypeRessource } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError, parseId } from '../middlewares/error.middleware';
import { creeraitUnCycle } from '../services/parcours-generator.service';
import { utilisateurPublic } from './auth.controller';

// ---------------------------------------------------------------------
// Schémas de validation
// ---------------------------------------------------------------------

const urlOptionnelle = z
  .string()
  .trim()
  .url('URL invalide')
  .nullable()
  .optional()
  .or(z.literal('').transform(() => null));

const editeurSchema = z.object({
  nom: z.string().trim().min(2).max(80),
  logoUrl: urlOptionnelle,
  siteWeb: urlOptionnelle,
});

const certificationSchema = z.object({
  editeurId: z.coerce.number().int().positive(),
  nom: z.string().trim().min(2).max(160),
  code: z.string().trim().min(2).max(40),
  niveau: z.nativeEnum(Niveau),
  domaine: z.nativeEnum(Domaine),
  dureeMois: z.coerce.number().min(0.5).max(36),
  validiteAns: z.coerce.number().int().min(1).max(10).nullable().optional(),
  coutTND: z.coerce.number().int().min(0).max(50_000),
  description: z.string().trim().min(10),
  prerequisIds: z.array(z.coerce.number().int().positive()).default([]),
});

const questionSchema = z
  .object({
    certificationId: z.coerce.number().int().positive(),
    intitule: z.string().trim().min(5),
    explications: z.string().trim().min(5),
    domaineSujet: z.string().trim().min(2).max(120),
    options: z
      .array(z.object({ texte: z.string().trim().min(1), estCorrecte: z.boolean() }))
      .min(2, 'Au moins 2 options')
      .max(6, 'Au plus 6 options'),
  })
  .refine((q) => q.options.filter((o) => o.estCorrecte).length === 1, {
    message: 'Une question doit avoir exactement une bonne réponse',
    path: ['options'],
  });

const ressourceSchema = z.object({
  certificationId: z.coerce.number().int().positive().nullable().optional(),
  titre: z.string().trim().min(2).max(180),
  type: z.nativeEnum(TypeRessource),
  url: z.string().trim().url('URL invalide'),
  description: z.string().trim().min(5),
  localisationTunisie: z.string().trim().max(200).nullable().optional(),
});

const roleSchema = z.object({ role: z.nativeEnum(Role) });

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
});

// ---------------------------------------------------------------------
// Vue d'ensemble
// ---------------------------------------------------------------------

export async function statistiques(_req: Request, res: Response) {
  const [
    utilisateurs,
    certifications,
    questions,
    ressources,
    parcours,
    tentatives,
    avisEnAttente,
    scoreMoyen,
    messagesATraiter,
  ] = await Promise.all([
    prisma.utilisateur.count(),
    prisma.certification.count(),
    prisma.question.count(),
    prisma.ressource.count(),
    prisma.parcours.count(),
    prisma.tentativeExamen.count(),
    prisma.avis.count({ where: { estValide: false } }),
    prisma.tentativeExamen.aggregate({ _avg: { scorePourcentage: true } }),
    prisma.messageContact.count({ where: { traite: false } }),
  ]);

  const sansQuestions = await prisma.certification.findMany({
    where: { questions: { none: {} } },
    select: { id: true, nom: true, code: true },
    orderBy: { nom: 'asc' },
  });

  res.json({
    utilisateurs,
    certifications,
    questions,
    ressources,
    parcours,
    tentatives,
    avisEnAttente,
    messagesATraiter,
    scoreMoyen: scoreMoyen._avg.scorePourcentage ? Math.round(scoreMoyen._avg.scorePourcentage) : null,
    certificationsSansQuestions: sansQuestions,
  });
}

// ---------------------------------------------------------------------
// Éditeurs
// ---------------------------------------------------------------------

export async function listerEditeurs(_req: Request, res: Response) {
  const editeurs = await prisma.editeur.findMany({
    orderBy: { nom: 'asc' },
    include: { _count: { select: { certifications: true } } },
  });
  res.json(editeurs);
}

export async function creerEditeur(req: Request, res: Response) {
  const data = editeurSchema.parse(req.body);
  res.status(201).json(await prisma.editeur.create({ data }));
}

export async function modifierEditeur(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const data = editeurSchema.parse(req.body);
  res.json(await prisma.editeur.update({ where: { id }, data }));
}

export async function supprimerEditeur(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const nb = await prisma.certification.count({ where: { editeurId: id } });
  if (nb > 0) throw AppError.conflict(`Impossible : ${nb} certification(s) utilisent encore cet éditeur`);
  await prisma.editeur.delete({ where: { id } });
  res.status(204).send();
}

// ---------------------------------------------------------------------
// Certifications
// ---------------------------------------------------------------------

export async function listerCertificationsAdmin(req: Request, res: Response) {
  const { q } = paginationSchema.parse(req.query);
  const certifications = await prisma.certification.findMany({
    where: q
      ? { OR: [{ nom: { contains: q, mode: 'insensitive' } }, { code: { contains: q, mode: 'insensitive' } }] }
      : {},
    orderBy: [{ domaine: 'asc' }, { niveau: 'asc' }, { nom: 'asc' }],
    include: {
      editeur: { select: { id: true, nom: true } },
      prerequis: { select: { prerequisId: true } },
      _count: { select: { questions: true, ressources: true, etapes: true } },
    },
  });
  res.json(certifications.map(({ prerequis, ...c }) => ({ ...c, prerequisIds: prerequis.map((p) => p.prerequisId) })));
}

async function verifierPrerequis(certificationId: number | null, prerequisIds: number[]): Promise<number[]> {
  const uniques = [...new Set(prerequisIds)];
  if (uniques.length === 0) return uniques;
  const existants = await prisma.certification.count({ where: { id: { in: uniques } } });
  if (existants !== uniques.length) throw AppError.badRequest('Un ou plusieurs prérequis n’existent pas');
  if (certificationId !== null && (await creeraitUnCycle(certificationId, uniques))) {
    throw AppError.badRequest('Ces prérequis créeraient une dépendance circulaire');
  }
  return uniques;
}

export async function creerCertification(req: Request, res: Response) {
  const { prerequisIds, ...data } = certificationSchema.parse(req.body);
  const prerequis = await verifierPrerequis(null, prerequisIds);
  // Une nouvelle certification n'a aucun dépendant : ses prérequis ne peuvent pas créer de cycle.
  const certification = await prisma.certification.create({
    data: {
      ...data,
      validiteAns: data.validiteAns ?? null,
      prerequis: { create: prerequis.map((prerequisId) => ({ prerequisId })) },
    },
  });
  res.status(201).json(certification);
}

export async function modifierCertification(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const { prerequisIds, ...data } = certificationSchema.parse(req.body);
  const prerequis = await verifierPrerequis(id, prerequisIds);

  const certification = await prisma.$transaction(async (tx) => {
    await tx.prerequis.deleteMany({ where: { certificationId: id } });
    return tx.certification.update({
      where: { id },
      data: {
        ...data,
        validiteAns: data.validiteAns ?? null,
        prerequis: { create: prerequis.map((prerequisId) => ({ prerequisId })) },
      },
    });
  });
  res.json(certification);
}

export async function supprimerCertification(req: Request, res: Response) {
  const id = parseId(req.params.id);
  await prisma.certification.delete({ where: { id } });
  res.status(204).send();
}

// ---------------------------------------------------------------------
// Questions d'examen
// ---------------------------------------------------------------------

export async function listerQuestions(req: Request, res: Response) {
  const certificationId = z.coerce.number().int().positive().optional().parse(req.query.certificationId);
  const questions = await prisma.question.findMany({
    where: certificationId ? { certificationId } : {},
    include: { options: { orderBy: { id: 'asc' } }, certification: { select: { id: true, nom: true, code: true } } },
    orderBy: [{ certificationId: 'asc' }, { id: 'asc' }],
  });
  res.json(questions);
}

export async function creerQuestion(req: Request, res: Response) {
  const { options, ...data } = questionSchema.parse(req.body);
  const question = await prisma.question.create({
    data: { ...data, options: { create: options } },
    include: { options: true },
  });
  res.status(201).json(question);
}

export async function modifierQuestion(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const { options, ...data } = questionSchema.parse(req.body);
  const question = await prisma.$transaction(async (tx) => {
    await tx.questionOption.deleteMany({ where: { questionId: id } });
    return tx.question.update({
      where: { id },
      data: { ...data, options: { create: options } },
      include: { options: true },
    });
  });
  res.json(question);
}

export async function supprimerQuestion(req: Request, res: Response) {
  await prisma.question.delete({ where: { id: parseId(req.params.id) } });
  res.status(204).send();
}

// ---------------------------------------------------------------------
// Ressources
// ---------------------------------------------------------------------

export async function listerRessourcesAdmin(_req: Request, res: Response) {
  const ressources = await prisma.ressource.findMany({
    include: { certification: { select: { id: true, nom: true, code: true } } },
    orderBy: [{ type: 'asc' }, { titre: 'asc' }],
  });
  res.json(ressources);
}

export async function creerRessource(req: Request, res: Response) {
  const data = ressourceSchema.parse(req.body);
  const ressource = await prisma.ressource.create({
    data: {
      ...data,
      certificationId: data.certificationId ?? null,
      localisationTunisie: data.localisationTunisie || null,
    },
  });
  res.status(201).json(ressource);
}

export async function modifierRessource(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const data = ressourceSchema.parse(req.body);
  const ressource = await prisma.ressource.update({
    where: { id },
    data: {
      ...data,
      certificationId: data.certificationId ?? null,
      localisationTunisie: data.localisationTunisie || null,
    },
  });
  res.json(ressource);
}

export async function supprimerRessource(req: Request, res: Response) {
  await prisma.ressource.delete({ where: { id: parseId(req.params.id) } });
  res.status(204).send();
}

// ---------------------------------------------------------------------
// Modération des avis
// ---------------------------------------------------------------------

export async function listerAvis(req: Request, res: Response) {
  const statut = z.enum(['en_attente', 'valides', 'tous']).default('en_attente').parse(req.query.statut);
  const avis = await prisma.avis.findMany({
    where: statut === 'tous' ? {} : { estValide: statut === 'valides' },
    include: {
      utilisateur: { select: { id: true, nom: true, email: true } },
      certification: { select: { id: true, nom: true, code: true } },
    },
    orderBy: { dateCreation: 'desc' },
  });
  res.json(avis);
}

export async function validerAvis(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const estValide = z.boolean().default(true).parse(req.body?.estValide);
  res.json(await prisma.avis.update({ where: { id }, data: { estValide } }));
}

export async function supprimerAvis(req: Request, res: Response) {
  await prisma.avis.delete({ where: { id: parseId(req.params.id) } });
  res.status(204).send();
}

// ---------------------------------------------------------------------
// Utilisateurs
// ---------------------------------------------------------------------

export async function listerUtilisateurs(req: Request, res: Response) {
  const { page, limite, q } = paginationSchema.parse(req.query);
  const where: Prisma.UtilisateurWhereInput = q
    ? { OR: [{ nom: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] }
    : {};
  const [total, utilisateurs] = await prisma.$transaction([
    prisma.utilisateur.count({ where }),
    prisma.utilisateur.findMany({
      where,
      orderBy: { dateCreation: 'desc' },
      skip: (page - 1) * limite,
      take: limite,
      include: { _count: { select: { parcours: true, tentatives: true } } },
    }),
  ]);
  res.json({
    items: utilisateurs.map((u) => ({
      ...utilisateurPublic(u),
      nbParcours: u._count.parcours,
      nbTentatives: u._count.tentatives,
    })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limite)),
    limite,
  });
}

export async function changerRole(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const { role } = roleSchema.parse(req.body);
  if (id === req.user!.id && role !== Role.ADMIN) {
    throw AppError.badRequest('Vous ne pouvez pas retirer votre propre rôle administrateur');
  }
  const utilisateur = await prisma.utilisateur.update({ where: { id }, data: { role } });
  res.json(utilisateurPublic(utilisateur));
}

export async function supprimerUtilisateur(req: Request, res: Response) {
  const id = parseId(req.params.id);
  if (id === req.user!.id) throw AppError.badRequest('Vous ne pouvez pas supprimer votre propre compte ici');
  await prisma.utilisateur.delete({ where: { id } });
  res.status(204).send();
}
