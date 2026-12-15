import { Router } from 'express';
import * as userStatisticsController from '../controllers/userStatisticsController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { updateUserStatisticsValidator } from '../validators/userStatisticsValidators';

const router = Router();

router.use(requireAuth);

router.get('/', userStatisticsController.getUserStatistics);
router.put('/', updateUserStatisticsValidator, validate, userStatisticsController.updateUserStatistics);

export default router;
