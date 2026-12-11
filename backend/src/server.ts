import fs from 'fs';
import path from 'path';
import express from 'express';
import compression from 'compression';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/db';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import { cachePublic, sansCache } from './middlewares/cache.middleware';
import authRoutes from './routes/auth.routes';
import certificationRoutes from './routes/certification.routes';
import parcoursRoutes from './routes/parcours.routes';
import examRoutes from './routes/exam.routes';
import userRoutes from './routes/user.routes';
import adminRoutes from './routes/admin.routes';
import contactRoutes from './routes/contact.routes';

/** Build Angular servi par l'API en production (un seul serveur à déployer). */
const DOSSIER_FRONTEND = path.resolve(__dirname, '../../frontend/dist/certipath/browser');

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  // Compression gzip des réponses (JSON, JS, CSS) : 3 à 5 fois moins de données transférées
  app.use(compression());
  app.use(cors({ origin: env.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  if (env.NODE_ENV !== 'test') app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  app.get('/api/sante', (_req, res) => {
    res.json({ statut: 'ok', service: 'certipath-api', date: new Date().toISOString() });
  });

  app.use('/api/auth', sansCache, authRoutes);
  app.use('/api/certifications', cachePublic(60));
  app.use('/api/ressources', cachePublic(300));
  app.use('/api', certificationRoutes);
  app.use('/api/parcours', sansCache, parcoursRoutes);
  app.use('/api/examens', sansCache, examRoutes);
  app.use('/api/moi', sansCache, userRoutes);
  app.use('/api/contact', sansCache, contactRoutes);
  app.use('/api/admin', sansCache, adminRoutes);

  servirFrontend(app);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

/**
 * En production, sert le site Angular compilé :
 * - fichiers à nom haché (main-XXXX.js…) mis en cache 1 an (« immutable ») ;
 * - index.html jamais mis en cache, pour recevoir immédiatement chaque nouvelle version ;
 * - toute autre URL hors /api renvoie index.html (routage Angular).
 */
function servirFrontend(app: express.Express): void {
  const index = path.join(DOSSIER_FRONTEND, 'index.html');
  if (!fs.existsSync(index)) return;

  app.use(
    express.static(DOSSIER_FRONTEND, {
      index: false,
      setHeaders: (res, fichier) => {
        // Fichiers à nom haché et polices : leur contenu ne change jamais sous le même nom
        const nomHache = /-[A-Z0-9]{8}\.(js|css)$/.test(fichier) || /[\\/]assets[\\/]fonts[\\/]/.test(fichier);
        res.setHeader('Cache-Control', nomHache ? 'public, max-age=31536000, immutable' : 'public, max-age=604800');
      },
    }),
  );
  app.get(/^\/(?!api(\/|$)).*/, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(index);
  });
  console.log(`🌐 Site Angular servi depuis ${DOSSIER_FRONTEND}`);
}

async function demarrer() {
  await connectDatabase();
  const app = createApp();
  const serveur = app.listen(env.PORT, () => {
    console.log(`🚀 API CertiPath sur http://localhost:${env.PORT}/api`);
  });

  const arret = async (signal: string) => {
    console.log(`\n${signal} reçu, arrêt en cours…`);
    serveur.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => void arret('SIGINT'));
  process.on('SIGTERM', () => void arret('SIGTERM'));
}

if (require.main === module) {
  demarrer().catch(async (err) => {
    console.error('❌ Impossible de démarrer le serveur :', err);
    await disconnectDatabase();
    process.exit(1);
  });
}
