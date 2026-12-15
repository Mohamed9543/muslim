import { body, query } from 'express-validator';

export const upsertDailyGoalValidator = [
  body('date').isString().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('date must be YYYY-MM-DD'),
  body('quranPagesTarget').optional().isInt({ min: 0, max: 604 }).toInt(),
  body('quranPagesRead').optional().isInt({ min: 0, max: 10000 }).toInt(),
  body('dhikrTarget').optional().isInt({ min: 0, max: 100000 }).toInt(),
  body('dhikrCompleted').optional().isInt({ min: 0, max: 1000000 }).toInt(),
];

export const dailyGoalQueryValidator = [
  query('date').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('date must be YYYY-MM-DD'),
  query('limit').optional().isInt({ min: 1, max: 366 }),
];
