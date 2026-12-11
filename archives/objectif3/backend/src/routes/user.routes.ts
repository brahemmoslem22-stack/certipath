import { Router } from 'express';
import { asyncHandler } from '../middlewares/error.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import { changerMotDePasse, mesBadges, modifierProfil, tableauDeBord } from '../controllers/user.controller';

/** Espace membre, monté sur /api/moi. */
const router = Router();
router.use(requireAuth);

router.get('/tableau-de-bord', asyncHandler(tableauDeBord));
router.get('/badges', asyncHandler(mesBadges));
router.patch('/profil', asyncHandler(modifierProfil));
router.patch('/mot-de-passe', asyncHandler(changerMotDePasse));

export default router;
