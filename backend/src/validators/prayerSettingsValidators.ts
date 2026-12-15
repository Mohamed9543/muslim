import { body } from 'express-validator';

export const upsertPrayerSettingsValidator = [
  body('city').isString().trim().notEmpty().withMessage('city is required'),
  body('country').optional().isString(),
  body('latitude').optional().isFloat({ min: -90, max: 90 }),
  body('longitude').optional().isFloat({ min: -180, max: 180 }),
  body('calcMethod').optional().isInt({ min: 0, max: 23 }),
  body('madhab').optional().isIn(['shafi', 'hanafi']),
  body('notificationsEnabled').optional().isBoolean(),
  body('notifyBefore').optional().isInt({ min: 0, max: 120 }),
  body('mutedPrayers').optional().isArray(),
];
