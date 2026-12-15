import { Router } from 'express';
import * as readingProgressController from '../controllers/readingProgressController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { updateReadingProgressValidator } from '../validators/readingProgressValidators';

const router = Router();

router.use(requireAuth);

router.get('/', readingProgressController.getReadingProgress);
router.put('/', updateReadingProgressValidator, validate, readingProgressController.updateReadingProgress);

export default router;
