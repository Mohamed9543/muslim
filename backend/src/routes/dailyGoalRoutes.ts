import { Router } from 'express';
import * as dailyGoalController from '../controllers/dailyGoalController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { dailyGoalQueryValidator, upsertDailyGoalValidator } from '../validators/dailyGoalValidators';

const router = Router();

router.use(requireAuth);

router.get('/', dailyGoalQueryValidator, validate, dailyGoalController.getDailyGoal);
router.get('/history', dailyGoalQueryValidator, validate, dailyGoalController.listDailyGoals);
router.put('/', upsertDailyGoalValidator, validate, dailyGoalController.upsertDailyGoal);

export default router;
