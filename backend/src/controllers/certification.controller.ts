import type { Request, Response } from 'express';
import { z } from 'zod';
import { Domaine, Niveau, type Prisma, TypeRessource } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError, parseId } from '../middlewares/error.middleware';
import type { PageResultat } from '../types';

/** Accepte « A,B » ou ?x=A&x=B et renvoie une liste. */
const listeDe = <T extends [string, ...string[]]>(valeurs: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) =>
      v === undefined ? [] : (Array.isArray(v) ? v : v.split(',')).map((s) => s.trim()).filter(Boolean),
    )
    .pipe(z.array(z.enum(valeurs)));

const catalogueSchema = z.object({
  q: z.string().trim().max(100).optional(),
  domaine: listeDe(Object.values(Domaine) as [Domaine, ...Domaine[]]),
  niveau: listeDe(Object.values(Niveau) as [Niveau, ...Niveau[]]),
  editeurId: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) =>
      v === undefined
        ? []
        : (Array.isArray(v) ? v : v.split(',')).map(Number).filter((n) => Number.isInteger(n) && n > 0),
    ),
  budgetMax: z.coerce.number().int().nonnegative().optional(),
  tri: z.enum(['pertinence', 'cout_asc', 'cout_desc', 'duree', 'nom', 'populaire']).default('pertinence'),
  avecExamen: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  limite: z.coerce.number().int().min(1).max(50).default(12),
});

const avisSchema = z.object({
  note: z.coerce.number().int().min(1).max(5),
  commentaire: z.string().trim().min(10, 'Le commentaire doit contenir au moins 10 caractères').max(1500),
  conseils: z.string().trim().max(1500).optional().nullable(),
});

const ressourcesSchema = z.object({
  type: z.nativeEnum(TypeRessource).optional(),
  certificationId: z.coerce.number().int().positive().optional(),
  q: z.string().trim().max(100).optional(),
});

const includeCarte = {
  editeur: { select: { id: true, nom: true, logoUrl: true } },
  _count: { select: { etapes: true, questions: true, avis: { where: { estValide: true } } } },
} satisfies Prisma.CertificationInclude;

type CertificationCarte = Prisma.CertificationGetPayload<{ include: typeof includeCarte }>;

/** Notes moyennes des avis validés, pour une liste de certifications. */
async function notesMoyennes(ids: number[]): Promise<Map<number, number>> {
  if (ids.length === 0) return new Map();
  const groupes = await prisma.avis.groupBy({
    by: ['certificationId'],
    where: { certificationId: { in: ids }, estValide: true },
    _avg: { note: true },
  });
  return new Map(groupes.map((g) => [g.certificationId, Math.round((g._avg.note ?? 0) * 10) / 10]));
}

function versCarte(c: CertificationCarte, notes: Map<number, number>) {
  return {
    id: c.id,
    nom: c.nom,
    code: c.code,
    niveau: c.niveau,
    domaine: c.domaine,
    dureeMois: c.dureeMois,
    validiteAns: c.validiteAns,
    coutTND: c.coutTND,
    description: c.description,
    editeur: c.editeur,
    nbParcours: c._count.etapes,
    nbQuestions: c._count.questions,
    nbAvis: c._count.avis,
    noteMoyenne: notes.get(c.id) ?? null,
  };
}

export async function listerCertifications(req: Request, res: Response) {
  const f = catalogueSchema.parse(req.query);

  const where: Prisma.CertificationWhereInput = {
    ...(f.domaine.length ? { domaine: { in: f.domaine } } : {}),
    ...(f.niveau.length ? { niveau: { in: f.niveau } } : {}),
    ...(f.editeurId.length ? { editeurId: { in: f.editeurId } } : {}),
    ...(f.budgetMax !== undefined ? { coutTND: { lte: f.budgetMax } } : {}),
    ...(f.avecExamen ? { questions: { some: {} } } : {}),
    ...(f.q
      ? {
          OR: [
            { nom: { contains: f.q, mode: 'insensitive' } },
            { code: { contains: f.q, mode: 'insensitive' } },
            { description: { contains: f.q, mode: 'insensitive' } },
            { editeur: { nom: { contains: f.q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.CertificationOrderByWithRelationInput[] = {
    pertinence: [{ niveau: 'asc' as const }, { nom: 'asc' as const }],
    cout_asc: [{ coutTND: 'asc' as const }],
    cout_desc: [{ coutTND: 'desc' as const }],
    duree: [{ dureeMois: 'asc' as const }],
    nom: [{ nom: 'asc' as const }],
    populaire: [{ etapes: { _count: 'desc' as const } }, { nom: 'asc' as const }],
  }[f.tri];

  const [total, certifications] = await prisma.$transaction([
    prisma.certification.count({ where }),
    prisma.certification.findMany({
      where,
      orderBy,
      include: includeCarte,
      skip: (f.page - 1) * f.limite,
      take: f.limite,
    }),
  ]);

  const notes = await notesMoyennes(certifications.map((c) => c.id));
  const resultat: PageResultat<ReturnType<typeof versCarte>> = {
    items: certifications.map((c) => versCarte(c, notes)),
    total,
    page: f.page,
    pages: Math.max(1, Math.ceil(total / f.limite)),
    limite: f.limite,
  };
  res.json(resultat);
}

export async function certificationsPopulaires(req: Request, res: Response) {
  const limite = z.coerce.number().int().min(1).max(12).default(4).parse(req.query.limite);
  const certifications = await prisma.certification.findMany({
    include: includeCarte,
    orderBy: [{ etapes: { _count: 'desc' } }, { niveau: 'asc' }, { nom: 'asc' }],
    take: limite,
  });
  const notes = await notesMoyennes(certifications.map((c) => c.id));
  res.json(certifications.map((c) => versCarte(c, notes)));
}

export async function optionsFiltres(_req: Request, res: Response) {
  const [editeurs, bornes] = await Promise.all([
    prisma.editeur.findMany({
      orderBy: { nom: 'asc' },
      select: { id: true, nom: true, _count: { select: { certifications: true } } },
    }),
    prisma.certification.aggregate({ _min: { coutTND: true }, _max: { coutTND: true } }),
  ]);
  res.json({
    editeurs: editeurs.map((e) => ({ id: e.id, nom: e.nom, nbCertifications: e._count.certifications })),
    domaines: Object.values(Domaine),
    niveaux: Object.values(Niveau),
    coutMin: bornes._min.coutTND ?? 0,
    coutMax: bornes._max.coutTND ?? 0,
  });
}

export async function detailCertification(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const c = await prisma.certification.findUnique({
    where: { id },
    include: {
      editeur: true,
      prerequis: { include: { prerequis: { include: { editeur: { select: { id: true, nom: true } } } } } },
      debloque: { include: { certification: { include: { editeur: { select: { id: true, nom: true } } } } } },
      ressources: { orderBy: { type: 'asc' } },
      avis: {
        where: { estValide: true },
        orderBy: { dateCreation: 'desc' },
        include: { utilisateur: { select: { nom: true, ecole: true } } },
      },
      _count: { select: { questions: true, etapes: true } },
    },
  });
  if (!c) throw AppError.notFound('Certification introuvable');

  const notes = c.avis.map((a) => a.note);
  const resume = (x: {
    id: number;
    nom: string;
    code: string;
    niveau: Niveau;
    coutTND: number;
    editeur: { id: number; nom: string };
  }) => ({
    id: x.id,
    nom: x.nom,
    code: x.code,
    niveau: x.niveau,
    coutTND: x.coutTND,
    editeur: x.editeur,
  });

  res.json({
    id: c.id,
    nom: c.nom,
    code: c.code,
    niveau: c.niveau,
    domaine: c.domaine,
    dureeMois: c.dureeMois,
    validiteAns: c.validiteAns,
    coutTND: c.coutTND,
    description: c.description,
    editeur: c.editeur,
    prerequis: c.prerequis.map((p) => resume(p.prerequis)),
    debloque: c.debloque.map((d) => resume(d.certification)),
    ressources: c.ressources,
    avis: c.avis.map((a) => ({
      id: a.id,
      note: a.note,
      commentaire: a.commentaire,
      conseils: a.conseils,
      dateCreation: a.dateCreation,
      auteur: a.utilisateur.nom,
      ecole: a.utilisateur.ecole,
    })),
    noteMoyenne: notes.length ? Math.round((notes.reduce((s, n) => s + n, 0) / notes.length) * 10) / 10 : null,
    nbQuestions: c._count.questions,
    nbParcours: c._count.etapes,
  });
}

export async function publierAvis(req: Request, res: Response) {
  const certificationId = parseId(req.params.id);
  const data = avisSchema.parse(req.body);

  const existe = await prisma.certification.findUnique({ where: { id: certificationId }, select: { id: true } });
  if (!existe) throw AppError.notFound('Certification introuvable');

  // Un avis par utilisateur et par certification ; toute modification repasse en modération
  const avis = await prisma.avis.upsert({
    where: { utilisateurId_certificationId: { utilisateurId: req.user!.id, certificationId } },
    create: { ...data, conseils: data.conseils || null, utilisateurId: req.user!.id, certificationId },
    update: { ...data, conseils: data.conseils || null, estValide: false, dateCreation: new Date() },
  });

  res.status(201).json({ ...avis, message: 'Merci ! Votre avis sera publié après validation par un administrateur.' });
}

export async function listerRessources(req: Request, res: Response) {
  const f = ressourcesSchema.parse(req.query);
  const ressources = await prisma.ressource.findMany({
    where: {
      ...(f.type ? { type: f.type } : {}),
      ...(f.certificationId ? { certificationId: f.certificationId } : {}),
      ...(f.q
        ? {
            OR: [
              { titre: { contains: f.q, mode: 'insensitive' } },
              { description: { contains: f.q, mode: 'insensitive' } },
              { localisationTunisie: { contains: f.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: { certification: { select: { id: true, nom: true, code: true } } },
    orderBy: [{ type: 'asc' }, { titre: 'asc' }],
  });
  res.json(ressources);
}
