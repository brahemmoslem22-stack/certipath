import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { AppError } from './error.middleware';

/**
 * Autorise uniquement les rôles listés.
 * À placer après requireAuth.
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(AppError.unauthorized());
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(AppError.forbidden('Vous n’avez pas les droits nécessaires pour cette action'));
      return;
    }
    next();
  };
}
