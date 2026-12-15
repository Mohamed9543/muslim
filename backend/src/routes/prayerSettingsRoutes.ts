import { Router } from 'express';
import * as prayerSettingsController from '../controllers/prayerSettingsController';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { upsertPrayerSettingsValidator } from '../validators/prayerSettingsValidators';

const router = Router();

router.use(requireAuth);

router.get('/', prayerSettingsController.getPrayerSettings);
router.put('/', upsertPrayerSettingsValidator, validate, prayerSettingsController.upsertPrayerSettings);
router.delete('/', prayerSettingsController.deletePrayerSettings);

export default router;
