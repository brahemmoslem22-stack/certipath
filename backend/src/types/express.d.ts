import type { AuthPayload } from './index';

declare global {
  namespace Express {
    interface Request {
      /** Renseigné par les middlewares d'authentification. */
      user?: AuthPayload;
    }
  }
}

export {};
