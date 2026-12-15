import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { UnauthorizedError } from '../utils/AppError';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
  };
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new UnauthorizedError('يجب تسجيل الدخول للوصول إلى هذا المحتوى');
  }

  const token = header.slice('Bearer '.length).trim();

  try {
    const payload = verifyAccessToken(token);
    req.user = { userId: payload.userId, email: payload.email };
    next();
  } catch (err) {
    throw new UnauthorizedError('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى');
  }
}

/** Attaches req.user if a valid token is present, but does not fail the request otherwise. */
export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    try {
      const payload = verifyAccessToken(token);
      req.user = { userId: payload.userId, email: payload.email };
    } catch {
      // ignore invalid token for optional auth
    }
  }
  next();
}
