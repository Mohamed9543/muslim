import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { ok } from '../utils/response';
import { NotFoundError } from '../utils/AppError';
import { getHadithProvider } from '../services/hadithService';
import { Hadith } from '../models/Hadith';
import { dayOfYear } from '../utils/dailyPick';

export const listHadith = catchAsync(async (req: Request, res: Response) => {
  const category = req.query.category as string | undefined;
  const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

  const provider = getHadithProvider();
  const result = await provider.list({ category, page, limit });
  return ok(res, 'Hadith list fetched', result);
});

export const getHadithById = catchAsync(async (req: Request, res: Response) => {
  const provider = getHadithProvider();
  const hadith = await provider.getById(req.params.id);
  if (!hadith) {
    throw new NotFoundError('لم يتم العثور على الحديث');
  }
  return ok(res, 'Hadith fetched', hadith);
});

export const searchHadith = catchAsync(async (req: Request, res: Response) => {
  const q = req.query.q as string;
  const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

  const provider = getHadithProvider();
  const result = await provider.search({ query: q, page, limit });
  return ok(res, 'Hadith search results', result);
});

export const listHadithCategories = catchAsync(async (_req: Request, res: Response) => {
  const provider = getHadithProvider();
  const categories = await provider.listCategories();
  return ok(res, 'Hadith categories fetched', categories);
});

/** Deterministically picks one hadith per calendar day (same for all users). */
export const getDailyHadith = catchAsync(async (_req: Request, res: Response) => {
  const total = await Hadith.countDocuments();
  if (total === 0) {
    return ok(res, 'No hadith available yet', null);
  }
  const index = dayOfYear() % total;
  const hadith = await Hadith.find().sort({ _id: 1 }).skip(index).limit(1);
  return ok(res, 'Daily hadith fetched', hadith[0] ?? null);
});
