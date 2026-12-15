import { body, param } from 'express-validator';

const STATUSES = ['active', 'paused', 'completed', 'abandoned'];
const readPagesRule = () =>
  body('readPages')
    .optional()
    .isArray({ max: 603 })
    .withMessage('readPages must be an array of at most 603 pages')
    .bail()
    .custom((pages: unknown[]) => pages.every((p) => Number.isInteger(p) && (p as number) >= 2 && (p as number) <= 604))
    .withMessage('readPages must contain Mushaf page numbers 2..604');

export const createKhatmaValidator = [
  body('title').isString().trim().notEmpty().isLength({ max: 80 }).withMessage('title is required (max 80 chars)'),
  body('targetDays').optional().isInt({ min: 1, max: 365 }).toInt(),
  body('targetEndDate').optional().isISO8601(),
  body('startDate').optional().isISO8601(),
  body('status').optional().isIn(STATUSES),
  readPagesRule(),
];

export const updateKhatmaValidator = [
  body('title').optional().isString().trim().notEmpty().isLength({ max: 80 }),
  body('status').optional().isIn(STATUSES),
  body('targetDays').optional().isInt({ min: 1, max: 365 }).toInt(),
  body('targetEndDate').optional().isISO8601(),
  body('pausedDays').optional().isInt({ min: 0, max: 3650 }).toInt(),
  readPagesRule(),
];

export const khatmaIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid khatma id'),
];

export const updateKhatmaProgressValidator = [
  body('date').isString().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('date must be YYYY-MM-DD'),
  body('juzCompleted').optional().isArray(),
  body('pagesRead').optional().isInt({ min: 0 }),
];
