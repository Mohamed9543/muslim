import { NextFunction, Request, Response } from 'express';
import { validationResult } from 'express-validator';
import { fail } from '../utils/response';

/** Run after express-validator chains to short-circuit with a 422 on validation failure. */
export function validate(req: Request, res: Response, next: NextFunction): void {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    fail(res, 422, 'البيانات المُدخلة غير صحيحة', errors.array());
    return;
  }
  next();
}
