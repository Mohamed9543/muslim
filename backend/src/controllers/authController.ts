import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { catchAsync } from '../utils/catchAsync';
import { created, ok } from '../utils/response';
import { AppError, ConflictError, UnauthorizedError } from '../utils/AppError';
import { User } from '../models/User';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { AuthRequest } from '../middleware/auth';

const SALT_ROUNDS = 10;

function buildAuthResponse(user: { _id: any; name: string; email: string }) {
  const payload = { userId: user._id.toString(), email: user.email };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  return {
    accessToken,
    refreshToken,
    user: { id: user._id.toString(), name: user.name, email: user.email },
  };
}

export const register = catchAsync(async (req: Request, res: Response) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ConflictError('يوجد حساب مسجّل بهذا البريد الإلكتروني بالفعل');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email: email.toLowerCase(), passwordHash });

  return created(res, 'تم إنشاء الحساب بنجاح', buildAuthResponse(user));
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new UnauthorizedError('البريد الإلكتروني أو كلمة المرور غير صحيحة');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new UnauthorizedError('البريد الإلكتروني أو كلمة المرور غير صحيحة');
  }

  return ok(res, 'تم تسجيل الدخول بنجاح', buildAuthResponse(user));
});

export const refresh = catchAsync(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new UnauthorizedError('انتهت صلاحية الجلسة، يرجى تسجيل الدخول مرة أخرى');
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    throw new UnauthorizedError('هذا الحساب لم يعد موجودًا');
  }

  return ok(res, 'تم تحديث الجلسة', buildAuthResponse(user));
});

export const logout = catchAsync(async (_req: Request, res: Response) => {
  // Stateless JWT: nothing to invalidate server-side without a token blacklist/store.
  // Client is expected to discard tokens. This endpoint exists for API symmetry
  // and as a hook point for a future token-blacklist implementation.
  return ok(res, 'تم تسجيل الخروج بنجاح');
});

export const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  // STUB: no email delivery is wired up yet. Always respond success to avoid
  // leaking which emails are registered. A future implementation should
  // generate a reset token, store it with an expiry, and send it via email.
  if (user) {
    // eslint-disable-next-line no-console
    console.log(`[auth] forgot-password requested for ${email} (stub - no email sent)`);
  }

  return ok(res, 'إذا كان هذا البريد الإلكتروني مسجلاً لدينا، فستصلك رسالة تحتوي على تعليمات إعادة تعيين كلمة المرور');
});

export const me = catchAsync(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user!.userId);
  if (!user) {
    throw new AppError('المستخدم غير موجود', 404);
  }
  return ok(res, 'بيانات المستخدم الحالي', { id: user._id.toString(), name: user.name, email: user.email });
});
