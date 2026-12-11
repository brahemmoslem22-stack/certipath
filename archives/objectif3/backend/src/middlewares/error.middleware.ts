import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from '../config/env';

/** Erreur métier avec code HTTP. */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }

  static badRequest(message: string, details?: unknown) {
    return new AppError(400, message, details);
  }
  static unauthorized(message = 'Authentification requise') {
    return new AppError(401, message);
  }
  static forbidden(message = 'Accès refusé') {
    return new AppError(403, message);
  }
  static notFound(message = 'Ressource introuvable') {
    return new AppError(404, message);
  }
  static conflict(message: string) {
    return new AppError(409, message);
  }
}

/**
 * Enveloppe un contrôleur asynchrone : toute promesse rejetée
 * est transmise au middleware d'erreurs (Express 4 ne le fait pas seul).
 */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

/** Lit un identifiant numérique dans les paramètres de route. */
export function parseId(value: string | undefined, nom = 'id'): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw AppError.badRequest(`Paramètre « ${nom} » invalide`);
  }
  return id;
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(AppError.notFound(`Route introuvable : ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message, details: err.details });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Données invalides',
      details: err.issues.map((i) => ({ champ: i.path.join('.'), message: i.message })),
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const cible = (err.meta?.target as string[] | undefined)?.join(', ') ?? 'champ';
      res.status(409).json({ message: `Cette valeur existe déjà (${cible})` });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Ressource introuvable' });
      return;
    }
    if (err.code === 'P2003') {
      res.status(409).json({ message: 'Opération impossible : des données liées existent encore' });
      return;
    }
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ message: 'Corps de requête JSON invalide' });
    return;
  }

  console.error(err);
  res.status(500).json({
    message: 'Erreur interne du serveur',
    ...(env.isProduction ? {} : { details: err instanceof Error ? err.message : String(err) }),
  });
}
