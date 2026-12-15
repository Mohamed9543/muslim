import { Response } from 'express';

export interface ApiResponseBody<T = any> {
  success: boolean;
  message: string;
  data: T;
}

export function sendResponse<T = any>(
  res: Response,
  statusCode: number,
  success: boolean,
  message: string,
  data: T = null as unknown as T
): Response {
  const body: ApiResponseBody<T> = { success, message, data };
  return res.status(statusCode).json(body);
}

export function ok<T = any>(res: Response, message: string, data?: T, statusCode = 200): Response {
  return sendResponse(res, statusCode, true, message, data as T);
}

export function created<T = any>(res: Response, message: string, data?: T): Response {
  return sendResponse(res, 201, true, message, data as T);
}

export function fail(res: Response, statusCode: number, message: string, data: any = null): Response {
  return sendResponse(res, statusCode, false, message, data);
}
