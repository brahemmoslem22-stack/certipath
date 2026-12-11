/**
 * Variables d'environnement minimales pour importer les services sans fichier .env.
 * Aucun test ne se connecte à la base : seules les fonctions pures sont testées.
 */
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';
process.env.JWT_SECRET ??= 'secret-de-test-suffisamment-long-pour-la-validation';
