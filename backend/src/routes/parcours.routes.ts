import { Router } from 'express';
import { asyncHandler } from '../middlewares/error.middleware';
import { optionalAuth, requireAuth } from '../middlewares/auth.middleware';
import {
  changerStatutEtape,
  detailParcours,
  generer,
  mesParcours,
  supprimerParcours,
} from '../controllers/parcours.controller';

const router = Router();

// Public : aperçu pour un visiteur, enregistrement pour un membre connecté
router.post('/generer', optionalAuth, asyncHandler(generer));

router.get('/', requireAuth, asyncHandler(mesParcours));
router.get('/:id', requireAuth, asyncHandler(detailParcours));
router.patch('/:id/etapes/:etapeId', requireAuth, asyncHandler(changerStatutEtape));
router.delete('/:id', requireAuth, asyncHandler(supprimerParcours));

export default router;
