import { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync';
import { ok } from '../utils/response';
import { NotFoundError } from '../utils/AppError';
import { AuthRequest } from '../middleware/auth';
import { Dhikr } from '../models/Dhikr';
import { DhikrProgress } from '../models/DhikrProgress';
import { dayOfYear } from '../utils/dailyPick';

export const listDhikr = catchAsync(async (req: Request, res: Response) => {
  const category = req.query.category as string | undefined;
  const filter = category ? { category } : {};
  const items = await Dhikr.find(filter).sort({ category: 1 });
  return ok(res, 'Dhikr list fetched', items);
});

export const listDhikrCategories = catchAsync(async (_req: Request, res: Response) => {
  const categories = await Dhikr.distinct('category');
  return ok(res, 'Dhikr categories fetched', categories);
});

/** Deterministically picks one dhikr per calendar day (same for all users). */
export const getDailyDhikr = catchAsync(async (_req: Request, res: Response) => {
  const total = await Dhikr.countDocuments();
  if (total === 0) {
    return ok(res, 'No dhikr available yet', null);
  }
  const index = dayOfYear() % total;
  const dhikr = await Dhikr.find().sort({ _id: 1 }).skip(index).limit(1);
  return ok(res, 'Daily dhikr fetched', dhikr[0] ?? null);
});

export const getDhikrById = catchAsync(async (req: Request, res: Response) => {
  const item = await Dhikr.findById(req.params.id);
  if (!item) throw new NotFoundError('لم يتم العثور على الذكر');
  return ok(res, 'Dhikr fetched', item);
});

export const getDhikrProgress = catchAsync(async (req: AuthRequest, res: Response) => {
  const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
  const progress = await DhikrProgress.find({ userId: req.user!.userId, date });
  return ok(res, 'Dhikr progress fetched', progress);
});

export const updateDhikrProgress = catchAsync(async (req: AuthRequest, res: Response) => {
  const { dhikrId, date, count, targetCount } = req.body;
  const progress = await DhikrProgress.findOneAndUpdate(
    { userId: req.user!.userId, dhikrId, date },
    {
      $set: { count, ...(targetCount !== undefined ? { targetCount } : {}) },
      $setOnInsert: { userId: req.user!.userId, dhikrId, date },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  return ok(res, 'Dhikr progress updated', progress);
});
