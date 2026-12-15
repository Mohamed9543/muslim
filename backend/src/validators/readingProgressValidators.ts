import { body } from 'express-validator';

export const updateReadingProgressValidator = [
  body('surah').isInt({ min: 1, max: 114 }).withMessage('surah must be between 1 and 114'),
  body('ayah').isInt({ min: 1 }).withMessage('ayah must be a positive integer'),
  body('page').optional().isInt({ min: 1 }),
  body('juz').optional().isInt({ min: 1, max: 30 }),
];
