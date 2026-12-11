import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Role, type Utilisateur } from '@prisma/client';
import { prisma } from '../config/db';
import { AppError } from '../middlewares/error.middleware';
import { signToken } from '../middlewares/auth.middleware';

const COUT_HACHAGE = 12;

const inscriptionSchema = z.object({
  nom: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères').max(120),
  email: z.string().trim().toLowerCase().email('Adresse e-mail invalide'),
  motDePasse: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .regex(/[A-Za-z]/, 'Le mot de passe doit contenir au moins une lettre')
    .regex(/\d/, 'Le mot de passe doit contenir au moins un chiffre'),
  // Le rôle ADMIN ne peut jamais être choisi à l'inscription
  role: z.enum([Role.ETUDIANT, Role.PROFESSIONNEL]).default(Role.ETUDIANT),
  ecole: z.string().trim().max(120).optional().nullable(),
});

const connexionSchema = z.object({
  email: z.string().trim().toLowerCase().email('Adresse e-mail invalide'),
  motDePasse: z.string().min(1, 'Mot de passe requis'),
});

/** Représentation publique d'un utilisateur (jamais de mot de passe). */
export function utilisateurPublic(u: Utilisateur) {
  return {
    id: u.id,
    nom: u.nom,
    email: u.email,
    role: u.role,
    ecole: u.ecole,
    dateCreation: u.dateCreation,
  };
}

function reponseAuth(u: Utilisateur) {
  return {
    token: signToken({ id: u.id, email: u.email, role: u.role }),
    utilisateur: utilisateurPublic(u),
  };
}

export async function inscription(req: Request, res: Response) {
  const data = inscriptionSchema.parse(req.body);

  const existe = await prisma.utilisateur.findUnique({ where: { email: data.email } });
  if (existe) throw AppError.conflict('Un compte existe déjà avec cette adresse e-mail');

  const utilisateur = await prisma.utilisateur.create({
    data: {
      nom: data.nom,
      email: data.email,
      motDePasse: await bcrypt.hash(data.motDePasse, COUT_HACHAGE),
      role: data.role,
      ecole: data.ecole || null,
    },
  });

  res.status(201).json(reponseAuth(utilisateur));
}

export async function connexion(req: Request, res: Response) {
  const { email, motDePasse } = connexionSchema.parse(req.body);

  const utilisateur = await prisma.utilisateur.findUnique({ where: { email } });
  // Même message dans les deux cas pour ne pas révéler les e-mails existants
  const valide = utilisateur ? await bcrypt.compare(motDePasse, utilisateur.motDePasse) : false;
  if (!utilisateur || !valide) throw AppError.unauthorized('E-mail ou mot de passe incorrect');

  res.json(reponseAuth(utilisateur));
}

export async function moi(req: Request, res: Response) {
  const utilisateur = await prisma.utilisateur.findUnique({ where: { id: req.user!.id } });
  if (!utilisateur) throw AppError.unauthorized('Compte introuvable');
  res.json(utilisateurPublic(utilisateur));
}
