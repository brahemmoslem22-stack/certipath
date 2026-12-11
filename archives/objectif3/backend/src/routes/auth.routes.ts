import { Router } from 'express';
import { asyncHandler } from '../middlewares/error.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import { connexion, inscription, moi } from '../controllers/auth.controller';

const router = Router();

router.post('/inscription', asyncHandler(inscription));
router.post('/connexion', asyncHandler(connexion));
router.get('/moi', requireAuth, asyncHandler(moi));

export default router;
