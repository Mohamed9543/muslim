import { Router } from 'express';
import * as dhikrController from '../controllers/dhikrController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', dhikrController.listDhikr);
router.get('/categories', dhikrController.listDhikrCategories);
router.get('/daily', dhikrController.getDailyDhikr);
router.get('/progress', requireAuth, dhikrController.getDhikrProgress);
router.post('/progress', requireAuth, dhikrController.updateDhikrProgress);
router.get('/:id', dhikrController.getDhikrById);

export default router;
