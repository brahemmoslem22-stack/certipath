import { PrismaClient } from '@prisma/client';
import { env } from './env';

/**
 * Instance unique de PrismaClient.
 * En développement, on la conserve sur l'objet global pour éviter
 * de multiplier les connexions lors des rechargements à chaud.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.isProduction ? ['error'] : ['warn', 'error'],
  });

if (!env.isProduction) {
  globalForPrisma.prisma = prisma;
}

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
  console.log('✅ Connexion PostgreSQL établie');
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
