import { param, query } from 'express-validator';

export const surahNumberValidator = [
  param('surahNumber').isInt({ min: 1, max: 114 }).withMessage('surahNumber must be between 1 and 114'),
];

export const ayahParamsValidator = [
  param('surahNumber').isInt({ min: 1, max: 114 }).withMessage('surahNumber must be between 1 and 114'),
  param('ayahNumber').isInt({ min: 1 }).withMessage('ayahNumber must be a positive integer'),
];

export const searchValidator = [
  query('q').isString().trim().isLength({ min: 1 }).withMessage('Query parameter q is required'),
];
