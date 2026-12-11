import { Router } from 'express';
import { asyncHandler } from '../middlewares/error.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import { demarrerExamen, historiqueTentatives, soumettreTentative } from '../controllers/exam.controller';

/** Les examens blancs sont réservés aux membres. */
const router = Router();
router.use(requireAuth);

router.get('/tentatives', asyncHandler(historiqueTentatives));
router.get('/:certificationId', asyncHandler(demarrerExamen));
router.post('/:certificationId/tentatives', asyncHandler(soumettreTentative));

export default router;
