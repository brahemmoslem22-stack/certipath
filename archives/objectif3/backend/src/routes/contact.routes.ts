import { Router } from 'express';
import { asyncHandler } from '../middlewares/error.middleware';
import { envoyerMessage } from '../controllers/contact.controller';

/** Formulaire de contact public, monté sur /api/contact. */
const router = Router();

router.post('/', asyncHandler(envoyerMessage));

export default router;
