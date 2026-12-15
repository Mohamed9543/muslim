import { param, query } from 'express-validator';

export const hadithIdValidator = [
  param('id').isMongoId().withMessage('Invalid hadith id'),
];

export const hadithSearchValidator = [
  query('q').isString().trim().isLength({ min: 1 }).withMessage('Query parameter q is required'),
];
