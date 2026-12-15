export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public data: any;

  constructor(message: string, statusCode = 500, data: any = null) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.data = data;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'العنصر المطلوب غير موجود') {
    super(message, 404);
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'طلب غير صالح', data: any = null) {
    super(message, 400, data);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'غير مصرح بالوصول') {
    super(message, 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'غير مسموح بهذا الإجراء') {
    super(message, 403);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'تعارض في البيانات') {
    super(message, 409);
  }
}
