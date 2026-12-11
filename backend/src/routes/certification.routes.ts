import { Router } from 'express';
import { asyncHandler } from '../middlewares/error.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import {
  certificationsPopulaires,
  detailCertification,
  listerCertifications,
  listerRessources,
  optionsFiltres,
  publierAvis,
} from '../controllers/certification.controller';

/** Monté sur /api : catalogue public et ressources. */
const router = Router();

router.get('/certifications', asyncHandler(listerCertifications));
router.get('/certifications/populaires', asyncHandler(certificationsPopulaires));
router.get('/certifications/filtres', asyncHandler(optionsFiltres));
router.get('/certifications/:id', asyncHandler(detailCertification));
router.post('/certifications/:id/avis', requireAuth, asyncHandler(publierAvis));

router.get('/ressources', asyncHandler(listerRessources));

export default router;
