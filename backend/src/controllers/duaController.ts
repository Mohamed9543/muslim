import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { ok } from '../utils/response';
import { NotFoundError } from '../utils/AppError';
import { Dua } from '../models/Dua';

export const listDuas = catchAsync(async (req: Request, res: Response) => {
  const category = req.query.category as string | undefined;
  const filter = category ? { category } : {};
  const items = await Dua.find(filter).sort({ category: 1 });
  return ok(res, 'Dua list fetched', items);
});

export const getDuaById = catchAsync(async (req: Request, res: Response) => {
  const item = await Dua.findById(req.params.id);
  if (!item) throw new NotFoundError('لم يتم العثور على الدعاء');
  return ok(res, 'Dua fetched', item);
});

export const listDuaCategories = catchAsync(async (_req: Request, res: Response) => {
  const categories = await Dua.distinct('category');
  return ok(res, 'Dua categories fetched', categories);
});
