import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/db';
import { AppError, parseId } from '../middlewares/error.middleware';

export const SUJETS_CONTACT = ['QUESTION', 'SUGGESTION', 'ERREUR_CATALOGUE', 'PARTENARIAT', 'AUTRE'] as const;

/** Délai minimal entre deux messages envoyés depuis la même adresse e-mail. */
const DELAI_ENTRE_MESSAGES_MS = 60_000;

const contactSchema = z.object({
  nom: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères').max(120),
  email: z.string().trim().toLowerCase().email('Adresse e-mail invalide'),
  sujet: z.enum(SUJETS_CONTACT, { errorMap: () => ({ message: 'Choisissez un sujet' }) }),
  message: z
    .string()
    .trim()
    .min(20, 'Le message doit contenir au moins 20 caractères')
    .max(3000, 'Le message ne doit pas dépasser 3 000 caractères'),
  // Champ invisible pour les humains : s'il est rempli, c'est un robot
  siteWeb: z.string().max(0).optional().or(z.literal('')),
});

export async function envoyerMessage(req: Request, res: Response) {
  const parsed = contactSchema.safeParse(req.body);
  // Robot détecté : on répond comme si tout allait bien, sans rien enregistrer
  if (!parsed.success && parsed.error.issues.some((i) => i.path[0] === 'siteWeb')) {
    res.status(201).json({ message: 'Merci, votre message a bien été envoyé.' });
    return;
  }
  const { siteWeb: _piege, ...data } = contactSchema.parse(req.body);

  const recent = await prisma.messageContact.findFirst({
    where: { email: data.email, dateCreation: { gte: new Date(Date.now() - DELAI_ENTRE_MESSAGES_MS) } },
    select: { id: true },
  });
  if (recent) throw new AppError(429, 'Vous venez déjà d’envoyer un message. Réessayez dans une minute.');

  await prisma.messageContact.create({ data });
  res.status(201).json({ message: 'Merci, votre message a bien été envoyé. Nous vous répondrons par e-mail.' });
}

// --- Back-office -------------------------------------------------------

export async function listerMessages(req: Request, res: Response) {
  const statut = z.enum(['a_traiter', 'traites', 'tous']).default('a_traiter').parse(req.query.statut);
  const messages = await prisma.messageContact.findMany({
    where: statut === 'tous' ? {} : { traite: statut === 'traites' },
    orderBy: { dateCreation: 'desc' },
  });
  res.json(messages);
}

export async function marquerMessage(req: Request, res: Response) {
  const id = parseId(req.params.id);
  const traite = z.boolean().default(true).parse(req.body?.traite);
  const message = await prisma.messageContact.update({ where: { id }, data: { traite } }).catch(() => {
    throw AppError.notFound('Message introuvable');
  });
  res.json(message);
}

export async function supprimerMessage(req: Request, res: Response) {
  await prisma.messageContact.delete({ where: { id: parseId(req.params.id) } });
  res.status(204).send();
}
