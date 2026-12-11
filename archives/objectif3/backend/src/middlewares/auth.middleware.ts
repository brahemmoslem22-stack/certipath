import type { NextFunction, Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import type { AuthPayload } from '../types';
import { AppError } from './error.middleware';

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  });
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function verifyToken(token: string): AuthPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload & AuthPayload;
    if (typeof decoded.id !== 'number' || !Object.values(Role).includes(decoded.role)) {
      throw new Error('Contenu du jeton invalide');
    }
    return { id: decoded.id, email: decoded.email, role: decoded.role };
  } catch {
    throw AppError.unauthorized('Session expirée ou jeton invalide, veuillez vous reconnecter');
  }
}

/** Exige un utilisateur connecté. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    next(AppError.unauthorized());
    return;
  }
  try {
    req.user = verifyToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

/** Renseigne req.user si un jeton valide est présent, sans l'exiger. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (token) {
    try {
      req.user = verifyToken(token);
    } catch {
      req.user = undefined;
    }
  }
  next();
}
