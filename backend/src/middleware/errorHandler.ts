import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';
import { fail } from '../utils/response';

export function notFoundHandler(req: Request, res: Response): Response {
  return fail(res, 404, `المسار غير موجود: ${req.method} ${req.originalUrl}`);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction): Response {
  if (err instanceof AppError) {
    return fail(res, err.statusCode, err.message, err.data);
  }

  // Mongoose validation error
  if (err?.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e: any) => e.message);
    return fail(res, 400, messages.join(', ') || 'حدث خطأ في التحقق من البيانات');
  }

  // Mongoose duplicate key error
  if (err?.code === 11000) {
    return fail(res, 409, 'هذه البيانات مسجّلة بالفعل');
  }

  // Mongoose cast error (bad ObjectId etc.)
  if (err?.name === 'CastError') {
    return fail(res, 400, 'قيمة غير صالحة في الطلب');
  }

  // JWT errors
  if (err?.name === 'JsonWebTokenError') {
    return fail(res, 401, 'رمز الدخول غير صالح');
  }
  if (err?.name === 'TokenExpiredError') {
    return fail(res, 401, 'انتهت صلاحية رمز الدخول');
  }

  // eslint-disable-next-line no-console
  console.error('[unhandled error]', err);
  return fail(res, 500, 'حدث خطأ في الخادم. حاول مرة أخرى لاحقًا');
}
