import type { NextFunction, Request, Response } from 'express';

/**
 * Cache HTTP court pour les données publiques du catalogue (identiques pour tous les visiteurs).
 * Le navigateur réutilise la réponse pendant `secondes`, puis la revalide en arrière-plan.
 */
export function cachePublic(secondes: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', `public, max-age=${secondes}, stale-while-revalidate=${secondes * 5}`);
    }
    next();
  };
}

/** Les réponses personnelles (espace membre, back-office) ne doivent jamais être mises en cache. */
export function sansCache(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Cache-Control', 'no-store');
  next();
}
