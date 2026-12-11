import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/db';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
import authRoutes from './routes/auth.routes';
import certificationRoutes from './routes/certification.routes';
import parcoursRoutes from './routes/parcours.routes';
import examRoutes from './routes/exam.routes';
import userRoutes from './routes/user.routes';
import adminRoutes from './routes/admin.routes';
import contactRoutes from './routes/contact.routes';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigins, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  if (env.NODE_ENV !== 'test') app.use(morgan(env.isProduction ? 'combined' : 'dev'));

  app.get('/api/sante', (_req, res) => {
    res.json({ statut: 'ok', service: 'certipath-api', date: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api', certificationRoutes);
  app.use('/api/parcours', parcoursRoutes);
  app.use('/api/examens', examRoutes);
  app.use('/api/moi', userRoutes);
  app.use('/api/contact', contactRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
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
