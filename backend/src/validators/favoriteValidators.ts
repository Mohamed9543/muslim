import { body, param } from 'express-validator';

export const quranFavoriteValidator = [
  body('surah').isInt({ min: 1, max: 114 }).withMessage('surah must be between 1 and 114'),
  body('ayah').isInt({ min: 1 }).withMessage('ayah must be a positive integer'),
];

export const quranBookmarkValidator = [
  body('surah').isInt({ min: 1, max: 114 }).withMessage('surah must be between 1 and 114'),
  body('ayah').isInt({ min: 1 }).withMessage('ayah must be a positive integer'),
  body('note').optional().isString().isLength({ max: 1000 }),
];

export const hadithFavoriteValidator = [
  body('hadithId').isMongoId().withMessage('Valid hadithId is required'),
];

export const duaFavoriteValidator = [
  body('duaId').isMongoId().withMessage('Valid duaId is required'),
];

export const favoriteIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid id'),
];
