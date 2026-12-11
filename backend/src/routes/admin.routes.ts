import { Router } from 'express';
import { Role } from '@prisma/client';
import { asyncHandler } from '../middlewares/error.middleware';
import { requireAuth } from '../middlewares/auth.middleware';
import { requireRole } from '../middlewares/role.middleware';
import * as admin from '../controllers/admin.controller';
import { listerMessages, marquerMessage, supprimerMessage } from '../controllers/contact.controller';

/** Back-office : toutes les routes exigent le rôle ADMIN. */
const router = Router();
router.use(requireAuth, requireRole(Role.ADMIN));

router.get('/statistiques', asyncHandler(admin.statistiques));

router.get('/editeurs', asyncHandler(admin.listerEditeurs));
router.post('/editeurs', asyncHandler(admin.creerEditeur));
router.put('/editeurs/:id', asyncHandler(admin.modifierEditeur));
router.delete('/editeurs/:id', asyncHandler(admin.supprimerEditeur));

router.get('/certifications', asyncHandler(admin.listerCertificationsAdmin));
router.post('/certifications', asyncHandler(admin.creerCertification));
router.put('/certifications/:id', asyncHandler(admin.modifierCertification));
router.delete('/certifications/:id', asyncHandler(admin.supprimerCertification));

router.get('/questions', asyncHandler(admin.listerQuestions));
router.post('/questions', asyncHandler(admin.creerQuestion));
router.put('/questions/:id', asyncHandler(admin.modifierQuestion));
router.delete('/questions/:id', asyncHandler(admin.supprimerQuestion));

router.get('/ressources', asyncHandler(admin.listerRessourcesAdmin));
router.post('/ressources', asyncHandler(admin.creerRessource));
router.put('/ressources/:id', asyncHandler(admin.modifierRessource));
router.delete('/ressources/:id', asyncHandler(admin.supprimerRessource));

router.get('/avis', asyncHandler(admin.listerAvis));
router.patch('/avis/:id', asyncHandler(admin.validerAvis));
router.delete('/avis/:id', asyncHandler(admin.supprimerAvis));

router.get('/messages', asyncHandler(listerMessages));
router.patch('/messages/:id', asyncHandler(marquerMessage));
router.delete('/messages/:id', asyncHandler(supprimerMessage));

router.get('/utilisateurs', asyncHandler(admin.listerUtilisateurs));
router.patch('/utilisateurs/:id/role', asyncHandler(admin.changerRole));
router.delete('/utilisateurs/:id', asyncHandler(admin.supprimerUtilisateur));

export default router;
